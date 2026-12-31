Fern Ad Blocker 2.0 • Desktop Vivaldi, Google Chrome, Brave and Microsoft Edge

Extract the ZIP to a permanent folder. In Vivaldi open Tools > Extensions,
enable Developer mode, click Load unpacked and select the Fern2 folder
containing manifest.json. Keep the folder in place. Reload existing tabs.

Click the Fern leaf, then Test rules. With defaults, expect ads blocked,
tracking blocked and control allowed. This simulates requests locally.
The badge counts network actions per tab, excluding hidden elements.
Other blockers can intercept requests before Fern sees them.

Pause on this site saves the hostname and reloads the tab. Save any work
on the page first. Exceptions include subdomains. Resuming removes all
exceptions covering this host, including any parent domain. Use Manage
domains to review them and add your own blocked domains (plain ASCII
hostnames, no URLs, wildcards or filter syntax). Your custom blocks stay
active independently of the two global switches. They block resource
requests, including frames, while allowing direct top-level navigation.
Reload open tabs after list edits or global switch changes.

Fern uses local browser rules. It requests access to HTTP and HTTPS pages
to hide common ad containers, and uses activeTab for the toolbar control.
No telemetry, remote code or external filter updates. Filters are a small
built-in list plus your edits. Some ads, including in-stream video and
first-party ads, may remain. If content disappears, pause Fern on that
site. Other blockers such as Vivaldi's own remain independent.

To uninstall, remove Fern in Tools > Extensions. Copy any custom lists
first if you want to keep them.

UPGRADING FROM 1.0
Copy your custom and paused domain lists as a backup. Keep the existing
extension installed. Copy the contents of Fern2 into the original Fern
directory, replacing the old files. The manifest must stay at the same
path. Click Reload on the extension card, check that it says 2.0.0, then
refresh open tabs. Check the global switches after updating. If installing
separately instead, disable the old version and paste your lists into
Manage domains. Each browser profile has its own settings.

NEW INSTALLATIONS
Use the Fern2 directory containing manifest.json. Open the appropriate page
and use Developer mode > Load unpacked.
Vivaldi          vivaldi://extensions
Google Chrome    chrome://extensions
Brave            brave://extensions
Microsoft Edge   edge://extensions

PICK ELEMENT
On an ordinary web page, open Fern and select Pick element. Hover to
preview, click once to hide, or press Escape to cancel. The saved pattern
applies across that hostname, even when automatic ad hiding is off.
Pause suspends it. Undo hide removes the last selection on that hostname.
Page layouts can change and a pattern may hide other content in the same
position. Frames can be hidden as a whole. Individual items inside frames
and closed shadow trees cannot be selected. Browser-protected pages and
sites that restrict styles may prevent hiding. The storage permission
keeps selectors and hostnames locally in this browser profile.

IMPORTING
Open Manage domains and choose a trusted local text file under 5 MB.
Supported examples include a bare domain, 0.0.0.0 ads.example.com,
127.0.0.1 ads.example.com and ||ads.example.com^ on separate lines.
Fern merges and deduplicates entries. Check the skipped count and review
the result before clicking Save domains. Full EasyList syntax, exceptions,
modifiers and cosmetic rules are unsupported. Avoid mixed lists relying on
exceptions. To back up lists, copy the text in each box before importing.
Large lists may exceed browser quotas. A failed rule update keeps the
previous rules. Changes are local and lists do not update automatically.
