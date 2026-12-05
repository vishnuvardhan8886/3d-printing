# FORMORA 3D — Physical 3D Printer Fleet Connection Guide

This guide details how to network, secure, and integrate physical FDM and SLA 3D printers with the FORMORA 3D Production Hub (`/admin/production` and `/admin/printers`).

---

## 1. Supported Printer Protocols & Firmwares

FORMORA 3D includes native telemetry connectors for the three most widely used studio printing protocols:

| Protocol | Typical Hardware | Supported Capabilities |
|---|---|---|
| **Moonraker (Klipper)** | Voron 2.4, RatRig, Creality Ender 3 S1 Pro (Klipperized), Sovol SV06 | Real-time nozzle/bed temp, layer height, G-code execution, job cancellation, webcam streams |
| **OctoPrint REST API** | Prusa i3 MK3S+ / MK4, Anycubic, Artillery | Status polling, tool temperatures, file upload, job pause/resume |
| **Bambu Lab LAN Mode** | Bambu Lab X1-Carbon, P1S, A1 Mini | Local MQTT telemetry, nozzle temps, chamber temp, remaining print time |
| **Manual Studio Mode** | Any standalone printer with SD card / USB stick | Studio technician updates job progress manually via UI |

---

## 2. Studio Local Area Network (LAN) Configuration

For reliable telemetry and uninterrupted printing, assign fixed IP addresses to all studio machines:

1. Access your studio router administration console (e.g., `192.168.1.1`).
2. Navigate to **DHCP Reservation** or **Static IP Assignment**.
3. Map each printer's MAC address to a designated IP:
   - `PRN-01` (Bambu Lab X1-C): `192.168.1.101`
   - `PRN-02` (Prusa MK4): `192.168.1.102`
   - `PRN-03` (Creality Ender 3 S1 Pro / Klipper): `192.168.1.103`
   - `PRN-04` (Elegoo Saturn 3 Ultra / Resin): `192.168.1.104`

---

## 3. Network Security & Public Internet Isolation

> [!CAUTION]
> **Never forward printer ports (7125, 5000, 80) to the public internet.**
> 3D printers contain high-power heating elements (nozzles reaching 300°C and beds reaching 110°C). Exposing unprotected printer APIs to public scanners creates severe fire and security hazards.

### Recommended Remote Access Architecture:
- Keep all printers strictly on an isolated studio subnet or VLAN.
- If the FORMORA 3D server is hosted in the cloud (e.g. Vercel), connect the studio subnet via a secure private mesh VPN such as **Tailscale** or **WireGuard**.
- Alternatively, deploy the lightweight FORMORA 3D Printer Bridge daemon on a studio Raspberry Pi that securely dials outbound to your cloud API via HTTPS webhooks.

---

## 4. Environment Variables Configuration

Configure the internal endpoints and API tokens in your environment:

```env
# Printer PRN-01 (Moonraker / Klipper)
PRINTER_PRN_01_URL="http://192.168.1.103:7125"
PRINTER_PRN_01_API_KEY="your-moonraker-api-key"

# Printer PRN-02 (OctoPrint REST API)
PRINTER_PRN_02_URL="http://192.168.1.102:5000"
PRINTER_PRN_02_API_KEY="your-octoprint-api-key"

# Printer PRN-03 (Bambu Lab LAN Mode)
PRINTER_PRN_03_URL="http://192.168.1.101:8883"
PRINTER_PRN_03_ACCESS_CODE="your-bambu-lan-code"
PRINTER_PRN_03_SERIAL="01P00A..."
```

---

## 5. Telemetry Attributes & Monitoring

When connected, the Production Hub automatically polls each printer's hardware state every 5 seconds:

- **Nozzle / Extruder Temperature**: Current vs Target (°C)
- **Heated Bed Temperature**: Current vs Target (°C)
- **Chamber Temperature**: Enclosed machines (°C)
- **Job Progress**: Percentage completed (`0%–100%`)
- **Print Time Remaining**: Calculated in minutes/seconds
- **Current File Name**: Loaded `.gcode` or `.3mf` file name

---

## 6. Simulation Mode & Offline Graceful Degradation

If a printer is turned off, disconnected from Wi-Fi, or unconfigured:

1. The connector catches connection timeouts gracefully (1.5-second timeout via `AbortController`) without blocking or crashing the web server.
2. The telemetry payload explicitly sets:
   ```json
   {
     "isSimulated": true,
     "connectionStatus": "disconnected",
     "state": "offline"
   }
   ```
3. In the admin UI (`/admin/printers`), the status pill displays **"Simulated Telemetry"** or **"Studio Manual Mode"**.
4. Studio technicians can manually click **"Start Job"**, adjust progress percentage, mark post-processing, and record quality inspection results directly from the web interface.

