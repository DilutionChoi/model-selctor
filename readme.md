# Auto Model Selector

Auto Model Selector is a Chrome extension that automatically selects your preferred AI model on ChatGPT, Claude, and Gemini.

It is useful if you regularly switch between model modes and want each site to open with the model you usually use. You can also choose `None` for any service if you do not want the extension to change that site's model.

## Supported Sites

- ChatGPT: `chatgpt.com`
- Claude: `claude.ai`
- Gemini: `gemini.google.com`

## Features

- Set a separate default model for ChatGPT, Claude, and Gemini.
- Choose `None` to disable automatic model selection for a specific service.
- Stores preferences locally using Chrome extension storage.
- Runs automatically when supported AI sites load or navigate within their single-page app interface.
- Includes Chrome extension icons in standard sizes.

## Available Model Options

### ChatGPT

- None
- Instant
- Thinking
- Pro

### Claude

- None
- Opus 3
- Haiku 4.5
- Sonnet 4.5
- Sonnet 4.6
- Opus 4.6
- Opus 4.7

### Gemini

- None
- Fast
- Thinking
- Pro

## Installation

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this project folder.
5. Pin the extension if you want quick access to the settings popup.

## Usage

1. Click the Auto Model Selector extension icon.
2. Pick the default model for each service.
3. Click **Save Settings**.
4. Open or refresh ChatGPT, Claude, or Gemini.

If a service is set to `None`, the extension will leave that site's current model unchanged.

## Project Structure

```text
manifest.json      Chrome extension manifest
popup.html         Settings popup UI
popup.js           Popup interaction logic
storage.js         Local settings storage helper
utils.js           Shared DOM and navigation utilities
chatgpt.js         ChatGPT model selection content script
claude.js          Claude model selection content script
gemini.js          Gemini model selection content script
icons/             Extension icon assets
```

## Notes

This extension works by interacting with each site's web UI. If ChatGPT, Claude, or Gemini changes its HTML structure, a content script may need to be updated.

The extension does not send your settings to an external server. Preferences are stored locally through `chrome.storage.local`.
