# NET / shift reference · edition 6

The export uses documentation ranges in place of external addresses and some internal addresses. Each substitute consistently identifies the same address across all attachments.

- 192.0.2.0/24 includes administrative devices and the backup store at 192.0.2.8.
- 10.7.44.0/24 belongs to the executive office. The workstation in room 913 on the ninth floor reaches the VPN gateway via NAT at 198.51.100.77. Several employees can share a NAT address.
- 10.8.0.0/24 is the tunnel address pool. The peer field identifies the address before connection. The ip field gives the address assigned until disconnect. Look for that address in the server and firewall logs. Executive consoles have reserved tunnel addresses, so an exception can take effect before a connection starts.
- 10.7.2.0/24 includes the file and archive servers. The firewall also records traffic between zones.
- 203.0.113.0/24 represents public addresses outside the organization. Network tickets list approved probes.

A flow can end long after sign-in. The firewall timestamp marks the end of the flow. bytes_out counts bytes from src to dst. One MiB equals 1,048,576 bytes. The counter alone cannot tell you what was sent.
