# Looking after the hosted demo

Plain-language notes for checking on, updating and fixing the public demo that
runs on Google Cloud. Set up on 2026-12-24.

## Where everything is

| What | Where |
| --- | --- |
| Public address | <https://santa.tailbf83dd.ts.net> |
| The server | Google Cloud project **Secret Santa** → Compute Engine → VM instances → `secret-santa-e2-micro` (zone `us-central1-a`, free e2-micro) |
| The code on the server | `~/santa` (a copy of the GitHub repo, checked out at a release tag) |
| The data | `~/santa/data/santa.db`, with backups in `~/santa/data/backups/` |
| The app's settings | `/etc/systemd/system/santa.service` |
| Tailscale admin | <https://login.tailscale.com/admin/machines> (the server is the machine named `santa`) |
| Deploy key | GitHub repo → Settings → Deploy keys → `santa server` (read-only) |

How it fits together: the app runs on the server as a **service** (it starts
by itself, and restarts if it crashes or the server reboots). **Tailscale
Funnel** carries visitors from the public address to the app. The server has
no open ports of its own.

## The 1-minute check

1. Open <https://santa.tailbf83dd.ts.net> on your phone. If the demo page
   loads, everything is fine. Nothing else to do.
2. If it doesn't load, open the server's terminal (next section) and work
   through [When something is wrong](#when-something-is-wrong).

## Getting into the server

"The server" means the Google Cloud machine. You reach it through a terminal
window in your browser:

1. Go to <https://console.cloud.google.com> → **☰ → Compute Engine → VM
   instances**.
2. On the `secret-santa-e2-micro` row, click **SSH**. A window opens with a
   prompt ending in `$`.

Everything in the grey boxes below is typed (or pasted) into that window. If
the browser asks whether to allow pasting, click **Allow**. Closing the window
does not stop the app.

## Handy commands

| To… | Type |
| --- | --- |
| See whether the app is running | `systemctl status santa --no-pager` (look for **active (running)**) |
| See the app's recent messages | `journalctl -u santa -n 50 --no-pager` |
| See the app's error log | `tail -n 30 ~/santa/data/errors.log` |
| Restart the app | `sudo systemctl restart santa` |
| See whether Funnel is on | `tailscale funnel status` |
| See which version is running | `cd ~/santa && git describe --tags` |
| Count the events | `curl -s http://127.0.0.1:8081/organizer \| grep -o '[0-9]* of [0-9]* events in use'` (only shows with 2 or more events) |
| List every organizer link | `curl -s http://127.0.0.1:8081/organizer \| grep -o 'https://santa[^"<]*/o/[^"<]*' \| sort -u` |
| Check disk space | `df -h /` (the **Use%** column; worry above 80%) |
| Check memory | `free -h` |
| Leave the terminal | `exit`, or just close the window |

## Updating to a new version

On your PC the usual routine applies: done-check, merge into `master`, push,
and tag the commit (for example `run-20270110-something`) and push the tag.
Then in the server's terminal:

```bash
cd ~/santa
npm run backup                     # copy of the data, safe while running
git fetch --tags
git checkout run-20270110-something   # the new tag
sudo systemctl restart santa
systemctl status santa --no-pager | head -5
```

Then do [the 1-minute check](#the-1-minute-check).

## Rolling back

If a new version misbehaves, go back to the previous tag:

```bash
cd ~/santa
git tag --sort=-creatordate | head -5   # the newest tags first
git checkout <previous-tag>
sudo systemctl restart santa
```

Only if the data itself needs putting back as well:

```bash
ls ~/santa/data/backups/                # pick the backup to restore
sudo systemctl stop santa
cd ~/santa/data
rm -f santa.db-wal santa.db-shm
cp backups/santa-YYYYMMDD-HHMMSS.db santa.db
sudo systemctl start santa
```

## Backups

- `cd ~/santa && npm run backup` writes a dated copy into `~/santa/data/backups/`.
- To keep a copy on your PC: in the SSH window click **DOWNLOAD FILE** and
  enter the full path, for example
  `/home/<your-user>/santa/data/backups/santa-20270110-120000.db`
  (`echo ~` shows the `/home/<your-user>` part).
- In demo mode there is nothing precious to back up. It matters once real
  parties are hosted.

## Changing a setting

The settings live in the service file. To switch from the demo to hosting real
parties, for example, remove the `SANTA_DEMO=on` line:

```bash
sudo nano /etc/systemd/system/santa.service
```

Edit, then press **Ctrl+O**, **Enter** to save and **Ctrl+X** to leave. Then:

```bash
sudo systemctl daemon-reload
sudo systemctl restart santa
```

The settings are listed in the README under **Run it**.

## Keeping the server up to date

About once a month:

```bash
sudo apt update && sudo apt upgrade -y
```

If it mentions a restart is needed, `sudo reboot`. The app and Funnel come
back by themselves within a minute.

## Costs and billing

- The server is meant to cost **$0**: one e2-micro in `us-central1`, a
  10 GB standard disk, Standard network tier (200 GB/month free outbound), no
  backups or snapshots, no Ops Agent.
- A **$1 budget alert** emails you if anything starts costing money. It only
  warns; it does not stop spending.
- To look: **☰ → Billing → Reports**. Costs should stay at $0.00 (the
  external IP address is the one line that might show a small charge).
- **Free trial ends about 2027-03-24** (90 days after sign-up). Before then,
  click **Activate full account** / **Upgrade** in Billing, or Google stops the
  server. After upgrading, the e2-micro stays free within the limits above.
- Never create a second VM, change the machine type, or switch the disk to
  Balanced or SSD: those are not free.

## When something is wrong

| What you see | What to do |
| --- | --- |
| Page doesn't load on your phone | In the server's terminal: `systemctl status santa --no-pager`. If it isn't **active (running)**, run `sudo systemctl restart santa` and look at `journalctl -u santa -n 50 --no-pager` for the reason. |
| App is running but the page still doesn't load | `tailscale funnel status`. If it shows nothing, run `sudo tailscale funnel --bg 8080`. If `tailscale status` says it is logged out, run `sudo tailscale up --hostname=santa` and open the link it prints. |
| The SSH button doesn't work or the VM row isn't green | The server is stopped: tick the row and click **Start / Resume**. Check Billing in case the trial ended. |
| `git fetch` says "Permission denied (publickey)" | The deploy key was removed on GitHub. Make a new one: `ssh-keygen -t ed25519 -f ~/.ssh/santa_deploy -N "" -C santa-server` (answer `y` to overwrite), then `cat ~/.ssh/santa_deploy.pub` and add it again under the repo's Deploy keys, read-only. |
| Budget alert email | Billing → Reports, group by SKU, to see what is charging. |
| The first load is very slow | Normal after a restart or long quiet spell: Tailscale renews the HTTPS certificate. Later loads are quick. |
