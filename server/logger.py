import logging
import os
from logging.handlers import RotatingFileHandler
from pathlib import Path

LOG_DIR = Path.home() / ".openspec-viewer" / "logs"
LOG_FILE = LOG_DIR / "app.log"

_logger = None


def get_logger() -> logging.Logger:
    global _logger
    if _logger is not None:
        return _logger

    LOG_DIR.mkdir(parents=True, exist_ok=True)

    _logger = logging.getLogger("openspec-viewer")
    _logger.setLevel(logging.DEBUG)

    if not _logger.handlers:
        handler = RotatingFileHandler(
            str(LOG_FILE),
            maxBytes=1024 * 1024,  # 1MB
            backupCount=3,
        )
        handler.setLevel(logging.DEBUG)
        formatter = logging.Formatter(
            "%(asctime)s [%(levelname)s] %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        handler.setFormatter(formatter)
        _logger.addHandler(handler)

    return _logger
