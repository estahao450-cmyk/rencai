export type Industry = '互联网' | '金融' | '教育' | '医疗' | '制造业' | '房地产' | '服务业' | '其他';
export type City = '北京' | '上海' | '广州' | '深圳' | '杭州' | '成都' | '武汉' | '南京' | '西安' | '其他';
export type CooperationStatus = '合作中' | '已暂停' | '已结束';
export type EnableStatus = '启用' | '禁用';
export type Level = 'A' | 'B' | 'C' | 'D';

export type Role = 'admin' | 'enterprise' | 'student';

export interface User {
  username: string;
  role: Role;
  name: string;
  email: string;
}

export interface Enterprise {
  id: string;
  name: string;
  industry: Industry;
  city: City;
  level: Level;
  internJobCount: number;
  fullTimeJobCount: number;
  cooperationStatus: CooperationStatus;
  enableStatus: EnableStatus;
  owner: string;
  updateTime: string;
  createTime: string;
}

export type JobType = '实习岗位' | '正式岗位';
export type JobStatus = '匹配中' | '已满' | '空置' | '暂停';
export type JobSource = '外部推荐' | '内部';

export interface Job {
  id: string;
  enterpriseId: string;
  enterpriseName: string;
  city: City;
  name: string;
  type: JobType;
  count: number;
  publisher: string;
  publishDate: string;
  status: JobStatus;
  professionalRequirements: string[];
  skillRequirements: string[];
  internPeriod?: [string, string]; // [start, end]
  canConvert?: boolean;
  owner: string;
  source: JobSource;
  recommender?: string;
}

export type StudentStatus = '待推荐' | '已推荐' | '已入岗' | '实习结束';
export type Grade = '大一' | '大二' | '大三' | '大四';

export interface Report {
  id: string;
  type: '日报' | '周报';
  date: string;
  content: string;
  summary?: string;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  school: string;
  major: string;
  grade: Grade;
  level: Level;
  intentionCity: City;
  intentionJobType: JobType;
  intentionJob: string;
  acceptContact: boolean;
  entryTime: string;
  skills: string[];
  interests: string[];
  // 能力模型
  languageAbility?: string; // 语言能力输入框
  skillAttachments?: string[]; // 技能附件（仅存文件名/描述）
  status: StudentStatus;
  creator: string;
  updateTime: string;
  // 实习信息 / 校园实践 / 职业认知
  internshipHistory?: string; // 过往实习经历（文本域）
  campusPractice?: string; // 校园实践（输入框/文本域）
  careerCognition?: string; // 职业认知（输入框/文本域）
  recommendedJobId?: string;
  avatar?: string;
  reports?: Report[];
}
