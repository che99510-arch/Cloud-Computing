import os
from datetime import datetime
from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from .data import MEMBERS


class EndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_index_returns_api_metadata(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["message"], "Cloud Computing Deployment Project API")
        self.assertEqual(response.data["version"], "1.0.0")
        self.assertIn("platform", response.data)
        datetime.fromisoformat(response.data["timestamp"])

    def test_members_returns_all_members_and_count(self):
        response = self.client.get("/members")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], len(MEMBERS))
        self.assertEqual(response.data["members"], MEMBERS)

    @patch.dict(os.environ, {"PLATFORM": "Test Platform"})
    def test_health_returns_status_and_runtime_details(self):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "healthy")
        self.assertEqual(response.data["platform"], "Test Platform")
        self.assertIsInstance(response.data["uptime"], float)
        datetime.fromisoformat(response.data["timestamp"])

    @patch.dict(os.environ, {"APP_NAME": "Test App", "PLATFORM": "Test Platform"})
    def test_config_returns_safe_environment_and_runtime_details(self):
        response = self.client.get("/config")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["environment"],
            {
                "NODE_ENV": "production",
                "APP_NAME": "Test App",
                "PLATFORM": "Test Platform",
            },
        )
        self.assertIn("django", response.data["dependencies"])
        self.assertIn("python", response.data["runtime"])

    def test_logs_returns_entries_with_count(self):
        entries = [
            {
                "timestamp": "2026-01-01T00:00:00+00:00",
                "level": "info",
                "message": "Test log entry",
            }
        ]
        with patch("api.views.get_logs", return_value=entries):
            response = self.client.get("/logs")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"count": 1, "logs": entries})

    def test_api_endpoints_reject_post_requests(self):
        for path in ("/", "/members", "/health", "/config", "/logs"):
            with self.subTest(path=path):
                response = self.client.post(path)
                self.assertEqual(response.status_code, 405)
