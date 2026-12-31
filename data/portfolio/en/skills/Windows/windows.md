## Windows
Basic Windows administration, TCP/IP configuration and DNS and DHCP troubleshooting. When a workstation has an address in 169.254.0.0/16, I check whether it obtained a DHCP lease.

### Active Directory · theoretical knowledge
I understand the role of domains, organizational units (OUs) and security groups. I can explain why successful domain authentication does not guarantee access to a folder. Authorization depends on permissions.

### PowerShell
I filter objects with `Where-Object`, sort them with `Sort-Object`, select properties with `Select-Object` and search text with `Select-String`.

The five processes with the largest working sets, in bytes

```
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 ProcessName, WorkingSet64
```
