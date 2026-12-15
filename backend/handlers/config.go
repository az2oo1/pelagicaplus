package handlers

import (
	"encoding/json"
	"log/slog"
	"os"

	"pelagica-backend/models"

	"github.com/gofiber/fiber/v3"
)

func configPath() string {
	path := os.Getenv("CONFIG_PATH")
	if path == "" {
		path = "config.json"
	}
	return path
}

// GetConfig remains read-only so clients can migrate legacy config.json settings into the Jellyfin plugin.
func GetConfig(c fiber.Ctx) error {
	path := configPath()

	data, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			data = []byte(`{}`)
		} else {
			slog.Error("Failed to read config file", "error", err)
			return c.Status(fiber.StatusInternalServerError).JSON(models.APIError{Error: "Failed to read config file"})
		}
	}

	return c.Status(fiber.StatusOK).
		Type("json").
		Send(data)
}

func GetServerAddress(c fiber.Ctx) error {
	serverAddress := os.Getenv("SERVER_ADDRESS")
	if serverAddress == "" {
		if data, err := os.ReadFile(configPath()); err == nil && len(data) > 0 {
			var cfg models.AppConfig
			if err := json.Unmarshal(data, &cfg); err == nil {
				serverAddress = cfg.ServerAddress
			}
		}
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"serverAddress": serverAddress,
	})
}
