"use strict";
const casePaths = [
  "/root/settlement.eml",
  "/home/user/Documents/baseline.csv",
  "/home/guest/Desktop/recovery_notice.txt",
  "/home/guest/Downloads/ctf-01.txt",
  "/home/guest/Downloads/sh4r_note.txt",
  "/home/guest/.recovery/courier.txt",
  "/home/user/Desktop/Intake.txt",
  "/home/user/Documents/Infrastructure/asset_inventory.csv",
  "/home/user/Documents/Infrastructure/network_segments.md",
  "/home/user/Documents/Infrastructure/logging_architecture.md",
  "/home/user/Documents/Procedures/incident_response.md",
  "/home/user/Documents/Procedures/evidence_handling.md",
  "/home/user/Documents/Procedures/data_retention.md",
  "/home/user/Documents/Procedures/escalation_matrix.md",
  "/home/user/Documents/Tickets/CH-71.txt",
  "/home/user/Documents/Tickets/CH-72.txt",
  "/home/user/Documents/Tickets/REQ-88.txt",
  "/home/user/Documents/Tickets/shift_register.txt",
  "/home/user/Documents/Communications/shift_handover.eml",
  "/home/user/Documents/Infrastructure/network_topology.svg",
  "/home/user/Documents/dispatch.eml",
  "/var/log/incident/0xDEAD_report.md",
  "/var/log/incident/revisions.csv",
  "/var/log/auth.log",
  "/var/log/access.log",
  "/var/log/vpn.log",
  "/var/log/firewall.log",
  "/var/log/syslog",
  "/var/log/incident/maintenance.txt",
  "/home/sh4r/Documents/personal_notes.md",
  "/home/sh4r/Documents/investigation.md",
  "/home/sh4r/Documents/argus_observations.txt",
  "/home/sh4r/.bash_history",
  "/home/sh4r/.backup/Backstage-Pass.conf",
  "/home/sh4r/.backup/Backstage-Pass.txt",
  "/home/sh4r/.evidence/evidence.archive.enc",
  "/home/sh4r/Documents/obsidian.eml",
  "/root/.classified/ARGUS/project_manifest.md",
  "/root/.classified/ARGUS/surveillance_database.enc",
  "/root/.classified/ARGUS/executive_approval.txt",
  "/root/.classified/0xDEAD/operation_order.txt",
  "/root/.classified/0xDEAD/original_audit.log",
  "/root/.classified/0xDEAD/identities.csv",
  "/root/final_report.md",
  "/root/.classified/0xDEAD/evidence_hashes.sha256"
];

// The virtual paths identify evidence, permissions and progress in both languages.
const translatedCaseFiles = new Set([
  ...casePaths.filter(path=>/\.(md|txt|eml|conf|enc|svg|sha256)$/i.test(path)),
  "/home/sh4r/Desktop/Operations.txt",
  "/home/hannah/Documents/crew_pass.txt"
]);
function caseAsset(path,language=os.lang){
  if(language!=="en")return null;
  if(path==="/opt/0xDEAD/README.md")return "./system/opt/0xDEAD/README.en.md";
  if(!translatedCaseFiles.has(path))return null;
  return "./data/incident/en/"+encodeURIComponent(path.split("/").pop());
}
