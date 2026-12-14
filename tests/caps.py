"""Byte caps (size tests). SKILL.md's cap is the 0.7.0 SKILL.md (14,583) plus about 1%; the reference caps are the
0.7.0 sizes plus about 3% (lowered to the 0.8.0 sizes plus about 3% where a file got smaller), so text can only grow
by a deliberate change here."""

SKILL_CAP = 15000  # 0.9.0: + the context watch inside long steps, Connected fixes in the report
REF_CAPS = {  # references/<file>: bytes
    'deploy.md': 9150,
    'nextjs.md': 11330,
    'other-tools.md': 1360,
    'php.md': 7230,
    'qa.md': 16300,  # 0.8.0: the pasted responsive snippet left (F4); 0.9.0: + connected work, the tap rule
    'start.md': 5300,  # 0.8.0: + the shared rule-lists line (F9); 0.9.0: + the Connected work heading
}
