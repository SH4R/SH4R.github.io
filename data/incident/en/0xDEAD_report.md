# ACHERON SYSTEMS · IR-17

**Incident closure report 0xDEAD**  
17 Nov 2026 · revision 3 · 22:24 UTC · CLOSED  
Classification P1 / loss of confidentiality · INTERNAL RESTRICTED  
Prepared and approved by Victor Hale, Security Director (VH-01)

## 1. Executive summary

The evening shift recorded a transfer of 842 MiB to a recipient outside the organization. A comparison of session records with traffic counters attributes the operation to administrator sh4r. No further transfers to that address had been recorded at the time of closure.

## 2. Scope

The review covered account SH-17, its assigned laptop A17, server srv-archive-01 and outbound traffic through fw-edge-01. The review window spans 21:40–22:10 UTC. The device listed on the employee’s equipment record was treated as the source workstation. The inventory snapshot was taken at 08:00.

## 3. Timeline

- 21:41:02 and 21:41:05 — two authentication attempts rejected.
- 21:41:09 — successful authentication of account sh4r on the archive server.
- 21:42:11 — privileged session opened.
- 21:46:08 — transfer to 203.0.113.81 over TCP/443 completed.
- 21:52:54 — SSH session closed.
- 22:10:00 — account suspended in the identity directory.

## 4. Technical findings

The server recorded use of a valid password. The account had permission to read the affected datasets. The firewall extract shows 882,900,992 outbound bytes. The destination address is absent from the backup storage register.

Laptop A17 was taken into custody. The most recent EDR summary for this device showed no active threats. Based on that finding, no additional disk image was acquired.

## 5. Root cause and impact

The incident was classified as deliberate misuse of privileges by an employee. The estimated scope of disclosure is based on transfer volume. The TLS stream contents were not reconstructed. The number of individuals whose data may have left the organization remains unknown.

## 6. Response and recovery

The account owner’s access was suspended. Auditing resumed at 22:15. The business continuity team is handling the archive outage that began at 21:51 under separate ticket BC-31. The outage was classified as an unrelated failure. A review of administrator export permissions was recommended.

## 7. Decision

I conclude that employee sh4r personally performed the export from laptop A17. No third-party involvement was identified. The matter has been referred to Human Resources. No further technical analysis is required.

## 8. Attachments

- A · AR01 authentication extract, process 18421 and sudo session.
- B · outbound flow summary, destination address and counters.

Revision history remains in the document management system. Controlled print, copy 02.  
VH-01 · signed in the DMS register · 22:24:00 UTC
