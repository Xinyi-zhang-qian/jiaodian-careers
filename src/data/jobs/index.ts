import type { Job } from '../../lib/types';

import coreVerified from './core-verified';
import leads from './leads-2026-09';
import shlab from './shlab-2026';
import restored from './restored-2026-10';
import beijing from './beijing-2026-11';
import shanghai from './shanghai-2026-11';
import crossDisciplinary from './cross-disciplinary-2026-11';
import publicSector from './public-sector-2026-11';
import researchInstitutes from './research-institutes-2026-11';
import enterpriseBigtech from './enterprise-bigtech-2026-11';
import publicSectorBjsh from './public-sector-bjsh-2026-11';
import tencentHuawei from './tencent-huawei-2026-11';
import comprehensive from './comprehensive-2026-11';
import languageHumanities from './language-humanities-2026-11';
import philInter from './phil-inter-2026-11';
import aiPmAi4sEditing from './ai-pm-ai4s-editing-2026-11';
import languageTranslation202612 from './language-translation-2026-12';
import bjYrdHumanities202612 from './bj-yrd-humanities-2026-12';
import ai4sPm202612 from './ai4s-pm-2026-12';
import ai4sPolicyPhil202612 from './ai4s-policy-phil-2026-12';

// 规范数据源唯一聚合入口：显式列出全部批次并聚合（契约 13，禁止目录扫描式动态导入）。
const jobsCatalog: Job[] = [...coreVerified, ...leads, ...shlab, ...restored, ...beijing, ...shanghai, ...crossDisciplinary, ...publicSector, ...researchInstitutes, ...enterpriseBigtech, ...publicSectorBjsh, ...tencentHuawei, ...comprehensive, ...languageHumanities, ...philInter, ...aiPmAi4sEditing, ...languageTranslation202612, ...bjYrdHumanities202612, ...ai4sPm202612, ...ai4sPolicyPhil202612];

export default jobsCatalog;
