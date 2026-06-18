#!/usr/bin/env python3
"""
Mobilerun Agent wrapper — called by the AGNT plugin Node.js side.
Usage: python mobilerun_agent.py --goal "command" [--serial SERIAL] [--reasoning]
Output: JSON to stdout with result, screenshot path, success status.
"""

import sys
import os
import json
import argparse
import traceback

def main():
    parser = argparse.ArgumentParser(description="Mobilerun Agent wrapper")
    parser.add_argument("--goal", required=True, help="Natural language command")
    parser.add_argument("--serial", default=None, help="Device serial")
    parser.add_argument("--reasoning", action="store_true", help="Enable reasoning mode")
    parser.add_argument("--output-dir", default=None, help="Directory for screenshots")
    args = parser.parse_args()

    try:
        from mobilerun import MobileAgent, MobileConfig, AndroidDriver
    except ImportError:
        print(json.dumps({
            "success": False,
            "error": "mobilerun not installed. Run: uv pip install mobilerun"
        }))
        sys.exit(1)

    try:
        # Build config
        config = MobileConfig()
        if args.serial:
            config.device_serial = args.serial

        agent = MobileAgent(
            goal=args.goal,
            config=config,
            reasoning=args.reasoning
        )

        result = agent.run()

        output = {
            "success": True,
            "result": str(result) if result else "Command executed successfully",
            "screenshot": None
        }

        # Check for screenshot in agent output
        if hasattr(result, 'screenshot_path') and result.screenshot_path:
            output["screenshot"] = result.screenshot_path
        elif hasattr(agent, 'last_screenshot') and agent.last_screenshot:
            output["screenshot"] = agent.last_screenshot

        print(json.dumps(output))

    except Exception as e:
        print(json.dumps({
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc()
        }))
        sys.exit(1)

if __name__ == "__main__":
    main()
