import { Enterprise, Job, Student } from './types';

export const INDUSTRIES = ['互联网', '金融', '教育', '医疗', '制造业', '房地产', '服务业', '其他'];
export const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '南京', '西安', '其他'];
export const GRADES = ['大一', '大二', '大三', '大四'];
export const LEVELS = ['A', 'B', 'C', 'D'];

export const MOCK_ENTERPRISES: Enterprise[] = [
  {
    id: 'ENT001',
    name: '腾讯科技',
    industry: '互联网',
    city: '深圳',
    level: 'A',
    internJobCount: 12,
    fullTimeJobCount: 45,
    cooperationStatus: '合作中',
    enableStatus: '启用',
    owner: '张三',
    updateTime: '2024-03-20',
    createTime: '2023-10-23',
  },
  {
    id: 'ENT002',
    name: '阿里巴巴',
    industry: '互联网',
    city: '杭州',
    level: 'A',
    internJobCount: 8,
    fullTimeJobCount: 30,
    cooperationStatus: '合作中',
    enableStatus: '启用',
    owner: '李四',
    updateTime: '2024-03-15',
    createTime: '2023-11-05',
  },
  {
    id: 'ENT003',
    name: '字节跳动',
    industry: '互联网',
    city: '北京',
    level: 'B',
    internJobCount: 20,
    fullTimeJobCount: 60,
    cooperationStatus: '合作中',
    enableStatus: '启用',
    owner: '王五',
    updateTime: '2024-03-18',
    createTime: '2023-12-12',
  }
];

export const MOCK_JOBS: Job[] = [
  {
    id: 'JOB001',
    enterpriseId: 'ENT001',
    enterpriseName: '腾讯科技',
    city: '深圳',
    name: '前端开发实习生',
    type: '实习岗位',
    count: 5,
    publisher: '张三',
    publishDate: '2024-03-01',
    status: '匹配中',
    professionalRequirements: ['计算机科学', '软件工程'],
    skillRequirements: ['React', 'TypeScript', 'Tailwind'],
    internPeriod: ['2024-04-01', '2024-10-01'],
    canConvert: true,
    owner: '张三',
    source: '内部',
  },
  {
    id: 'JOB002',
    enterpriseId: 'ENT002',
    enterpriseName: '阿里巴巴',
    city: '杭州',
    name: 'Java后端工程师',
    type: '正式岗位',
    count: 10,
    publisher: '李四',
    publishDate: '2024-02-15',
    status: '空置',
    professionalRequirements: ['计算机相关专业'],
    skillRequirements: ['Java', 'Spring Boot', 'MySQL'],
    owner: '李四',
    source: '内部',
  }
];

export const MOCK_STUDENTS: Student[] = [
  {
    id: 'STU001',
    name: '陈小明',
    phone: '13800138000',
    school: '清华大学',
    major: '计算机科学',
    grade: '大三',
    level: 'A',
    intentionCity: '北京',
    intentionJobType: '实习岗位',
    intentionJob: '前端开发',
    acceptContact: true,
    entryTime: '2024-03-01',
    skills: ['JavaScript', 'Vue'],
    interests: ['篮球', '编程'],
    status: '已入岗',
    creator: '系统管理员',
    updateTime: '2024-03-25',
    avatar: 'https://picsum.photos/seed/student1/200/200',
    reports: [
      { id: 'R001', type: '日报', date: '2024-03-25', content: '今天完成了登录页面的UI开发，对接了验证码接口。' },
      { id: 'R002', type: '周报', date: '2024-03-22', content: '本周主要负责用户中心模块的重构，优化了列表加载速度。', summary: '工作进展顺利，下周计划开始权限管理模块。' }
    ]
  },
  {
    id: 'STU002',
    name: '张美玲',
    phone: '13911223344',
    school: '复旦大学',
    major: '软件工程',
    grade: '大四',
    level: 'B',
    intentionCity: '上海',
    intentionJobType: '正式岗位',
    intentionJob: 'Java开发',
    acceptContact: true,
    entryTime: '随时',
    skills: ['Java', 'Spring'],
    interests: ['阅读', '旅游'],
    status: '待推荐',
    creator: '系统管理员',
    updateTime: '2024-03-28',
  }
];
