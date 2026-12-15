package handlers

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"os"
	"path"
	"pelagica-backend/models"
	"strings"
	"time"

	"github.com/gofiber/fiber/v3"
)

const seerrSessionCookieName = "seer_session"

func getSeerrUrl(c fiber.Ctx) (string, error) {
	// 1. Prefer Jellyfin plugin config when jellyfin_url is provided
	jellyfinURL := strings.TrimRight(c.Query("jellyfin_url"), "/")
	if strings.HasPrefix(jellyfinURL, "http://") || strings.HasPrefix(jellyfinURL, "https://") {
		client := &http.Client{Timeout: 5 * time.Second}
		if resp, err := client.Get(jellyfinURL + "/Pelagica/Config"); err == nil {
			defer resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				if data, err := io.ReadAll(resp.Body); err == nil {
					var cfg models.AppConfig
					if err := json.Unmarshal(data, &cfg); err == nil && cfg.SeerrUrl != "" {
						return strings.TrimRight(cfg.SeerrUrl, "/"), nil
					}
				}
			}
		}
	}

	// 2. Fallback to legacy local config.json
	cfgPath := os.Getenv("CONFIG_PATH")
	if cfgPath == "" {
		cfgPath = "config.json"
	}
	data, err := os.ReadFile(cfgPath)
	if err != nil {
		return "", err
	}
	var cfg models.AppConfig
	if err := json.Unmarshal(data, &cfg); err != nil {
		return "", err
	}
	if cfg.SeerrUrl == "" {
		return "", errors.New("seerr URL not configured")
	}
	return strings.TrimRight(cfg.SeerrUrl, "/"), nil
}

func setSeerrSessionCookie(c fiber.Ctx, resp *http.Response) {
	for _, cookie := range resp.Cookies() {
		if cookie.Name != "connect.sid" {
			continue
		}
		c.Cookie(&fiber.Cookie{
			Name:     seerrSessionCookieName,
			Value:    cookie.Value,
			Path:     "/",
			HTTPOnly: true,
			SameSite: "Lax",
			Expires:  cookie.Expires,
		})
		return
	}
}

type seerrQuickConnectSupportedResponse struct {
	Supported bool `json:"supported"`
}

func GetSeerrQuickConnectSupported(c fiber.Ctx) error {
	seerrUrl, err := getSeerrUrl(c)
	if err != nil || seerrUrl == "" {
		return c.JSON(seerrQuickConnectSupportedResponse{Supported: false})
	}

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Get(seerrUrl + "/api/v1/auth/jellyfin/quickconnect/check?secret=-")
	if err != nil {
		return c.JSON(seerrQuickConnectSupportedResponse{Supported: false})
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body)

	return c.JSON(seerrQuickConnectSupportedResponse{Supported: resp.StatusCode == http.StatusBadRequest})
}

func SeerrQuickConnectInitiate(c fiber.Ctx) error {
	seerrUrl, err := getSeerrUrl(c)
	if err != nil || seerrUrl == "" {
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Seerr not configured"})
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Post(seerrUrl+"/api/v1/auth/jellyfin/quickconnect/initiate", "application/json", nil)
	if err != nil {
		slog.Error("Seerr quick connect initiate failed", "error", err)
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Failed to reach Seerr"})
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Failed to read Seerr response"})
	}

	return c.Status(resp.StatusCode).Type("json").Send(body)
}

type seerrQuickConnectAuthenticateRequest struct {
	Secret string `json:"secret"`
}

func SeerrQuickConnectAuthenticate(c fiber.Ctx) error {
	var req seerrQuickConnectAuthenticateRequest
	if err := c.Bind().Body(&req); err != nil || req.Secret == "" {
		return c.Status(fiber.StatusBadRequest).JSON(models.APIError{Error: "Secret is required"})
	}

	seerrUrl, err := getSeerrUrl(c)
	if err != nil || seerrUrl == "" {
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Seerr not configured"})
	}

	payload, err := json.Marshal(map[string]string{"secret": req.Secret})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: "Failed to build Seerr request"})
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Post(seerrUrl+"/api/v1/auth/jellyfin/quickconnect/authenticate", "application/json", bytes.NewReader(payload))
	if err != nil {
		slog.Error("Seerr quick connect authenticate failed", "error", err)
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Failed to reach Seerr"})
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(models.APIError{Error: "Failed to read Seerr response"})
	}

	if resp.StatusCode != http.StatusOK {
		return c.Status(resp.StatusCode).Type("json").Send(body)
	}

	setSeerrSessionCookie(c, resp)
	return c.Status(fiber.StatusOK).Type("json").Send(body)
}

func ProxySeerrRequest(c fiber.Ctx) error {
	seerrUrl, err := getSeerrUrl(c)
	if err != nil || seerrUrl == "" {
		return c.Status(fiber.StatusBadRequest).JSON(models.APIError{Error: "Seerr is not configured"})
	}

	wildcardPath := c.Params("*")
	method := c.Method()
	bodyBytes := c.Body()

	username := c.Get("X-Seerr-Username")
	password := c.Get("X-Seerr-Password")
	sessionCookie := c.Cookies(seerrSessionCookieName)

	jar, _ := cookiejar.New(nil)
	if sessionCookie != "" {
		if parsedUrl, err := url.Parse(seerrUrl); err == nil {
			jar.SetCookies(parsedUrl, []*http.Cookie{
				{Name: "connect.sid", Value: sessionCookie},
			})
		}
	}

	client := &http.Client{
		Jar:     jar,
		Timeout: 15 * time.Second,
	}

	executeRequest := func() (*http.Response, error) {
		u, err := url.Parse(seerrUrl)
		if err != nil {
			return nil, err
		}

		u.Path = path.Join(u.Path, "api/v1", wildcardPath)

		queryParams := url.Values{}
		for k, v := range c.Queries() {
			if k == "jellyfin_url" {
				continue
			}
			queryParams.Set(k, v)
		}
		u.RawQuery = strings.ReplaceAll(queryParams.Encode(), "+", "%20")

		targetUrl := u.String()

		var bodyReader io.Reader
		if len(bodyBytes) > 0 {
			bodyReader = bytes.NewReader(bodyBytes)
		}

		req, err := http.NewRequest(method, targetUrl, bodyReader)
		if err != nil {
			return nil, err
		}

		if len(bodyBytes) > 0 {
			req.Header.Set("Content-Type", "application/json")
		}

		return client.Do(req)
	}

	// 1. Try request
	resp, err := executeRequest()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: fmt.Sprintf("Failed to contact Seerr: %v", err)})
	}
	defer resp.Body.Close()

	// 2. Login with Jellyfin credentials & retry on 401/403
	if (resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden) && username != "" && password != "" {
		loginUrl := fmt.Sprintf("%s/api/v1/auth/jellyfin", seerrUrl)
		loginBody, _ := json.Marshal(map[string]string{
			"username": username,
			"password": password,
		})

		loginReq, err := http.NewRequest("POST", loginUrl, bytes.NewBuffer(loginBody))
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: "Failed to create login request"})
		}
		loginReq.Header.Set("Content-Type", "application/json")

		loginResp, err := client.Do(loginReq)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: fmt.Sprintf("Login request failed: %v", err)})
		}
		setSeerrSessionCookie(c, loginResp)
		loginResp.Body.Close()

		if loginResp.StatusCode == http.StatusOK {
			resp2, err := executeRequest()
			if err != nil {
				return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: fmt.Sprintf("Failed to contact Seerr after login: %v", err)})
			}
			defer resp2.Body.Close()

			body, _ := io.ReadAll(resp2.Body)
			c.Status(resp2.StatusCode)
			c.Set("Content-Type", "application/json")
			return c.Send(body)
		} else {
			return c.Status(loginResp.StatusCode).JSON(models.APIError{Error: fmt.Sprintf("Seerr login failed: status %d", loginResp.StatusCode)})
		}
	}

	body, _ := io.ReadAll(resp.Body)
	c.Status(resp.StatusCode)
	c.Set("Content-Type", "application/json")
	return c.Send(body)
}
