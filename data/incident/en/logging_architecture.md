# LOG-04 / Where the records come from

Clocks were synchronized with ntp-01. All exports cover 17 Nov 2026 UTC. These extracts are limited to the scope of the case. They cannot rule out activity outside that scope.

- access.log is a CSV export from acs-sector-07. It records reader and badge IDs. Leaving the building and logging out are separate events.
- vpn.log contains one JSON object per gateway event. Tunnel IDs are local to the gateway. The IAM register uses the same employee ID for the certificate and badge.
- auth.log contains SSH, PAM and IAM entries. Pair the PID with the host and time. sudo opens a privileged user context.
- syslog records configuration changes, service status and endpoint agent reports. The archive server requires a key by default. The configd service records temporary exceptions.
- firewall.log contains flow records. revisions.csv comes from the document management system. Filter by case number.

## Local auditing outage

In DC-02, log-mirror-01 collects events from the bastion, credential vault, change management system, file server, console, service monitor, proxy and EDR agent. Stopping auditd on AR01 leaves a gap on that server. Other sources keep sending their own events independently. The name “mirror” predates this expansion.

In the isolated image, Mini SIEM displays the source and line number. For SSH, user and src come from the message. For PAM, actor identifies who initiated the context switch. Normalization leaves missing values blank. Keep the original entry for verification.
