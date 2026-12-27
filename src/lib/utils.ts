// 向后兼容重导出：领域分类枚举与归一化纯函数唯一权威定义位于 src/domain/taxonomy.ts。
export {
  REGIONS,
  ZHEJIANG_CITIES,
  JIANGSU_CITIES,
  DISCIPLINES,
  ORG_TYPES,
  JOB_TYPES,
  EDUCATION_LEVELS,
  JOB_STATUSES,
  JOB_FUNCTIONS,
  getListingKind,
  normalizeSearchText,
  normalizeCity,
  educationMinimum,
  educationMatches,
} from '../domain/taxonomy';
export type { ListingKind } from '../domain/taxonomy';
