"""Byte caps (size tests). SKILL.md's cap is the 0.10.0 SKILL.md (14,201, trimmed 5% under 0.9.0) plus about 1%;
the reference caps are the 0.7.0 sizes plus about 3% (lowered to the 0.8.0 sizes plus about 3% where a file got
smaller), so text can only grow by a deliberate change here."""

SKILL_CAP = 16610  # 0.13.0: 16,549 with lean rule 10; 0.11.0: + the lean rules block (SKILLS-OVERHAUL-51, 2.6 KB); 0.10.0 was 14,360
REF_CAPS = {  # references/<file>: bytes
    'deploy.md': 9150,
    'nextjs.md': 11810,  # 0.10.0: 11,469 + the lead-email standard and its checker
    'other-tools.md': 1360,
    'php.md': 7490,  # 0.10.0: 7,272 + the dry-run mail checked by lead_email_check.py
    'qa.md': 17170,  # 0.9.0: + connected work, the tap rule; 0.10.0: 16,673 + the lead-email standard, code checks
    'start.md': 5420,  # 0.8.0: + the shared rule-lists line (F9); 0.9.0: + the Connected work heading; 0.12.2: + the badge rule
}
