# Fern Ad Blocker

A local Manifest V3 ad and tracker blocker for desktop Vivaldi, Google Chrome, Brave and Microsoft Edge. No build step or external dependencies.

## Install

1. Download and extract the repository ZIP or clone this repository.
2. Open your browser's extensions page using the address below.
3. Enable **Developer mode**, choose **Load unpacked** and select the **Fern2** folder containing manifest.json.
4. Keep that folder in place and refresh open tabs.

| Browser | Extensions page |
| --- | --- |
| Vivaldi | `vivaldi://extensions` |
| Chrome | `chrome://extensions` |
| Brave | `brave://extensions` |
| Edge | `edge://extensions` |

## Use Fern

Open Fern in the toolbar to pause blocking for a site, manage domains or test network rules. Choose **Pick element** and click a missed ad to hide it across that hostname. Press Escape to cancel or use **Undo hide** to reverse a selection.

Fern applies bundled rules locally. It stores custom selections in the browser profile and sends no telemetry. Filters do not update automatically. Some ads, including in-stream video, may remain. See the [usage guide](Fern2/README.txt) for updates, permissions and supported list formats.

## Tests

Run the simulated extension and picker tests from the repository root with Node.js.

```sh
cd Fern2
node ../tests/extension.cjs
node ../tests/picker.cjs
```

For a browser check, load the unpacked extension and click **Test rules**. With default settings the two simulated ad and tracking requests should be blocked and the control allowed.
