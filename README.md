# Mobilerun Bridge — AGNT Plugin

Control Android devices and AVDs via the Mobilerun AI agent framework.

## Prerequisites

- **Python** (>=3.11, <3.14)
- **ADB** (Android Debug Bridge) installed and on PATH
- **Mobilerun** Python package: `uv pip install mobilerun`
- **Android device** with Developer Options + USB debugging enabled
- **Mobilerun Portal** app installed on device

## Plugin Tools

| Tool | Purpose |
|---|---|
| `mobilerun-execute` | Natural language → device action (AI agent) |
| `mobilerun-driver` | Low-level: tap, swipe, type, screenshot, press buttons |
| `mobilerun-cli` | Raw CLI commands for scripting |
| `mobilerun-device` | Device management: list, create AVD, connect |

## Setup

1. Install Python deps:
   ```bash
   uv pip install mobilerun
   ```

2. Verify ADB connection:
   ```bash
   adb devices
   ```

3. Install Portal app:
   ```bash
   mobilerun portal install
   ```

## Architecture

```
AGNT Workflow → Node.js tool → Python script → Mobilerun SDK → ADB → Device
```

- **Execute & Driver** tools use Python API for structured output
- **CLI** tool spawns `mobilerun run` for raw scripting
- **Device** tool shells out to `adb` and `avdmanager` directly
