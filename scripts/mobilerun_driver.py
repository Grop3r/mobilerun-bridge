#!/usr/bin/env python3
"""
Mobilerun low-level driver wrapper — called by AGNT plugin.
Usage: python mobilerun_driver.py --action tap --x 500 --y 800 [--serial SERIAL]
Output: JSON to stdout.
"""

import sys
import os
import json
import argparse
import traceback
import base64

def main():
    parser = argparse.ArgumentParser(description="Mobilerun Driver wrapper")
    parser.add_argument("--action", required=True,
                        choices=["tap", "swipe", "input_text", "screenshot", "press_button", "start_app", "get_ui"])
    parser.add_argument("--serial", default=None, help="Device serial")
    parser.add_argument("--x", type=int, default=None, help="X coordinate")
    parser.add_argument("--y", type=int, default=None, help="Y coordinate")
    parser.add_argument("--x2", type=int, default=None, help="End X for swipe")
    parser.add_argument("--y2", type=int, default=None, help="End Y for swipe")
    parser.add_argument("--duration-ms", type=int, default=300, help="Swipe duration ms")
    parser.add_argument("--text", default=None, help="Text to type")
    parser.add_argument("--button", default=None, choices=["back", "home", "enter", "volume_up", "volume_down", "power"])
    parser.add_argument("--package", default=None, help="App package to launch")
    parser.add_argument("--output-dir", default=None, help="Screenshot output directory")
    args = parser.parse_args()

    try:
        from mobilerun import AndroidDriver
    except ImportError:
        print(json.dumps({
            "success": False,
            "error": "mobilerun not installed. Run: uv pip install mobilerun"
        }))
        sys.exit(1)

    try:
        driver = AndroidDriver(serial=args.serial)
        driver.connect()

        result = {"success": True, "result": "", "screenshot": None, "ui_elements": None}

        if args.action == "tap":
            if args.x is None or args.y is None:
                print(json.dumps({"success": False, "error": "x and y required for tap"}))
                sys.exit(1)
            driver.tap(args.x, args.y)
            result["result"] = f"Tapped at ({args.x}, {args.y})"

        elif args.action == "swipe":
            if any(v is None for v in [args.x, args.y, args.x2, args.y2]):
                print(json.dumps({"success": False, "error": "x, y, x2, y2 required for swipe"}))
                sys.exit(1)
            driver.swipe(args.x, args.y, args.x2, args.y2, duration_ms=args.duration_ms)
            result["result"] = f"Swiped from ({args.x},{args.y}) to ({args.x2},{args.y2})"

        elif args.action == "input_text":
            if not args.text:
                print(json.dumps({"success": False, "error": "text required for input_text"}))
                sys.exit(1)
            driver.input_text(args.text)
            result["result"] = f"Typed: {args.text}"

        elif args.action == "screenshot":
            output_dir = args.output_dir or os.path.join(os.path.expanduser("~"), ".agnt", "mobilerun-screenshots")
            os.makedirs(output_dir, exist_ok=True)
            screenshot = driver.screenshot()
            if screenshot:
                save_path = os.path.join(output_dir, f"screenshot_{os.getpid()}.png")
                if isinstance(screenshot, bytes):
                    with open(save_path, "wb") as f:
                        f.write(screenshot)
                else:
                    screenshot.save(save_path)
                result["screenshot"] = save_path
                result["result"] = f"Screenshot saved to {save_path}"
            else:
                result["result"] = "Screenshot returned None"

        elif args.action == "press_button":
            if not args.button:
                print(json.dumps({"success": False, "error": "button required for press_button"}))
                sys.exit(1)
            driver.press_button(args.button)
            result["result"] = f"Pressed: {args.button}"

        elif args.action == "start_app":
            if not args.package:
                print(json.dumps({"success": False, "error": "package required for start_app"}))
                sys.exit(1)
            driver.start_app(args.package)
            result["result"] = f"Started app: {args.package}"

        elif args.action == "get_ui":
            ui = driver.get_ui_tree()
            if ui:
                result["ui_elements"] = json.dumps(ui) if isinstance(ui, (dict, list)) else str(ui)
                result["result"] = "UI tree retrieved"
            else:
                result["result"] = "UI tree is empty"

        print(json.dumps(result))

    except Exception as e:
        print(json.dumps({
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc()
        }))
        sys.exit(1)

if __name__ == "__main__":
    main()
