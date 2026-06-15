// (v4) 所有职业阶段数据
export const CAREER_STAGES: Record<string, { name: string; stages: { level: number; tag: string; title: string; tag_age: number; reqs: Record<string,number>; promo: string }[] }> = {
  "accountant": {
    name: "\u4f1a\u8ba1",
    stages: [
      {
            "level": 0,
            "tag": "career:accountant:cashier",
            "title": "出纳",
            "tag_age": 0,
            "reqs": {
                  "S_val": 20,
                  "W": 10
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:accountant:accountant",
            "title": "会计",
            "tag_age": 7,
            "reqs": {
                  "S_val": 35,
                  "I": 40,
                  "W": 20
            },
            "promo": "evt_accountant_promote_accountant"
      },
      {
            "level": 2,
            "tag": "career:accountant:finance_manager",
            "title": "财务主管",
            "tag_age": 12,
            "reqs": {
                  "S_val": 55,
                  "W": 40,
                  "I": 55
            },
            "promo": "evt_accountant_promote_manager"
      },
      {
            "level": 3,
            "tag": "career:accountant:cfo",
            "title": "财务总监",
            "tag_age": 16,
            "reqs": {
                  "S_val": 75,
                  "W": 60,
                  "I": 65
            },
            "promo": "evt_accountant_promote_cfo"
      }
],
  },
  "architect": {
    name: "\u5efa\u7b51\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:architect:junior",
            "title": "助理建筑师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 30,
                  "I": 35
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:architect:architect",
            "title": "建筑师",
            "tag_age": 7,
            "reqs": {
                  "S_val": 50,
                  "I": 50,
                  "W": 25
            },
            "promo": "evt_architect_promote_architect"
      },
      {
            "level": 2,
            "tag": "career:architect:senior",
            "title": "主创建筑师",
            "tag_age": 12,
            "reqs": {
                  "S_val": 70,
                  "W": 50,
                  "I": 60
            },
            "promo": "evt_architect_promote_senior"
      },
      {
            "level": 3,
            "tag": "career:architect:chief",
            "title": "首席建筑师",
            "tag_age": 17,
            "reqs": {
                  "S_val": 88,
                  "W": 70,
                  "I": 70
            },
            "promo": "evt_architect_promote_chief"
      }
],
  },
  "chef": {
    name: "\u53a8\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:chef:apprentice",
            "title": "学徒",
            "tag_age": 0,
            "reqs": {
                  "T": 25
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:chef:cook",
            "title": "厨师",
            "tag_age": 6,
            "reqs": {
                  "S_val": 25,
                  "T": 30
            },
            "promo": "evt_chef_promote_cook"
      },
      {
            "level": 2,
            "tag": "career:chef:head_chef",
            "title": "主厨",
            "tag_age": 10,
            "reqs": {
                  "S_val": 45,
                  "W": 30,
                  "I": 45
            },
            "promo": "evt_chef_promote_head"
      },
      {
            "level": 3,
            "tag": "career:chef:executive_chef",
            "title": "行政总厨",
            "tag_age": 15,
            "reqs": {
                  "S_val": 65,
                  "W": 50,
                  "I": 55
            },
            "promo": "evt_chef_promote_executive"
      }
],
  },
  "construction_worker": {
    name: "\u5efa\u7b51\u5de5\u4eba",
    stages: [
      {
            "level": 0,
            "tag": "career:construction_worker:apprentice",
            "title": "学徒工",
            "tag_age": 0,
            "reqs": {
                  "T": 35
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:construction_worker:skilled",
            "title": "技工",
            "tag_age": 6,
            "reqs": {
                  "S_val": 20,
                  "T": 30
            },
            "promo": "evt_construction_promote_skilled"
      },
      {
            "level": 2,
            "tag": "career:construction_worker:foreman",
            "title": "工头",
            "tag_age": 10,
            "reqs": {
                  "S_val": 35,
                  "W": 25,
                  "I": 40
            },
            "promo": "evt_construction_promote_foreman"
      },
      {
            "level": 3,
            "tag": "career:construction_worker:pm",
            "title": "项目经理",
            "tag_age": 14,
            "reqs": {
                  "S_val": 55,
                  "W": 45,
                  "I": 55
            },
            "promo": "evt_construction_promote_pm"
      }
],
  },
  "content_creator": {
    name: "\u81ea\u5a92\u4f53\u535a\u4e3b",
    stages: [
      {
            "level": 0,
            "tag": "career:content_creator:novice",
            "title": "新手博主",
            "tag_age": 0,
            "reqs": {
                  "T": 28,
                  "I": 25
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:content_creator:rising",
            "title": "万粉博主",
            "tag_age": 5,
            "reqs": {
                  "S_val": 30,
                  "I": 40,
                  "W": 15
            },
            "promo": "evt_creator_promote_rising"
      },
      {
            "level": 2,
            "tag": "career:content_creator:established",
            "title": "知名博主",
            "tag_age": 10,
            "reqs": {
                  "S_val": 55,
                  "W": 40,
                  "I": 55
            },
            "promo": "evt_creator_promote_established"
      },
      {
            "level": 3,
            "tag": "career:content_creator:kol",
            "title": "头部KOL",
            "tag_age": 14,
            "reqs": {
                  "S_val": 75,
                  "W": 65,
                  "I": 65
            },
            "promo": "evt_creator_promote_kol"
      }
],
  },
  "counselor": {
    name: "\u5fc3\u7406\u54a8\u8be2\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:counselor:intern",
            "title": "实习咨询师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 30,
                  "I": 35,
                  "E": 30
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:counselor:licensed",
            "title": "执业咨询师",
            "tag_age": 8,
            "reqs": {
                  "S_val": 45,
                  "I": 50,
                  "W": 25
            },
            "promo": "evt_counselor_promote_licensed"
      },
      {
            "level": 2,
            "tag": "career:counselor:senior",
            "title": "资深咨询师",
            "tag_age": 13,
            "reqs": {
                  "S_val": 65,
                  "I": 65,
                  "W": 45
            },
            "promo": "evt_counselor_promote_senior"
      },
      {
            "level": 3,
            "tag": "career:counselor:founder",
            "title": "心理机构创始人",
            "tag_age": 17,
            "reqs": {
                  "S_val": 80,
                  "W": 65,
                  "I": 75
            },
            "promo": "evt_counselor_promote_founder"
      }
],
  },
  "data_analyst": {
    name: "\u6570\u636e\u5206\u6790\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:data_analyst:junior",
            "title": "数据分析员",
            "tag_age": 0,
            "reqs": {
                  "S_val": 30,
                  "W": 18
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:data_analyst:analyst",
            "title": "数据分析师",
            "tag_age": 7,
            "reqs": {
                  "S_val": 45,
                  "I": 45,
                  "W": 30
            },
            "promo": "evt_analyst_promote_analyst"
      },
      {
            "level": 2,
            "tag": "career:data_analyst:senior",
            "title": "高级分析师",
            "tag_age": 11,
            "reqs": {
                  "S_val": 65,
                  "W": 50,
                  "I": 60
            },
            "promo": "evt_analyst_promote_senior"
      },
      {
            "level": 3,
            "tag": "career:data_analyst:cdo",
            "title": "首席数据官",
            "tag_age": 15,
            "reqs": {
                  "S_val": 80,
                  "W": 70,
                  "I": 70
            },
            "promo": "evt_analyst_promote_cdo"
      }
],
  },
  "delivery_rider": {
    name: "\u5916\u5356\u9a91\u624b",
    stages: [
      {
            "level": 0,
            "tag": "career:delivery_rider:regular",
            "title": "普通骑手",
            "tag_age": 0,
            "reqs": {
                  "W": 5,
                  "T": 30
            },
            "promo": ""
      }
],
  },
  "diplomat": {
    name: "\u5916\u4ea4\u5b98",
    stages: [
      {
            "level": 0,
            "tag": "career:diplomat:attache",
            "title": "随员",
            "tag_age": 0,
            "reqs": {
                  "S_val": 35,
                  "I": 40
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:diplomat:third_secretary",
            "title": "三等秘书",
            "tag_age": 7,
            "reqs": {
                  "S_val": 55,
                  "I": 50,
                  "W": 25
            },
            "promo": "evt_diplomat_promote_third"
      },
      {
            "level": 2,
            "tag": "career:diplomat:counsellor",
            "title": "参赞",
            "tag_age": 13,
            "reqs": {
                  "S_val": 75,
                  "I": 65,
                  "W": 45
            },
            "promo": "evt_diplomat_promote_counsellor"
      },
      {
            "level": 3,
            "tag": "career:diplomat:ambassador",
            "title": "大使",
            "tag_age": 18,
            "reqs": {
                  "S_val": 92,
                  "W": 70,
                  "I": 80
            },
            "promo": "evt_diplomat_promote_ambassador"
      }
],
  },
  "doctor": {
    name: "\u533b\u751f",
    stages: [
      {
            "level": 0,
            "tag": "career:doctor:resident",
            "title": "住院医师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 30,
                  "I": 35
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:doctor:attending",
            "title": "主治医师",
            "tag_age": 10,
            "reqs": {
                  "S_val": 50,
                  "I": 50,
                  "W": 30
            },
            "promo": "evt_doctor_promote_attending"
      },
      {
            "level": 2,
            "tag": "career:doctor:deputy_chief",
            "title": "副主任医师",
            "tag_age": 12,
            "reqs": {
                  "S_val": 65,
                  "I": 60,
                  "W": 45
            },
            "promo": "evt_doctor_promote_deputy"
      },
      {
            "level": 3,
            "tag": "career:doctor:chief",
            "title": "主任医师",
            "tag_age": 15,
            "reqs": {
                  "S_val": 80,
                  "I": 70,
                  "W": 60
            },
            "promo": "evt_doctor_promote_chief"
      },
      {
            "level": 4,
            "tag": "career:doctor:director",
            "title": "科室主任",
            "tag_age": 20,
            "reqs": {
                  "S_val": 90,
                  "I": 80,
                  "W": 75
            },
            "promo": "evt_doctor_promote_director"
      }
],
  },
  "farmer": {
    name: "\u519c\u4e1a\u4ece\u4e1a\u8005",
    stages: [
      {
            "level": 0,
            "tag": "career:farmer:smallholder",
            "title": "个体农户",
            "tag_age": 0,
            "reqs": {
                  "T": 28
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:farmer:specialized",
            "title": "专业种植户",
            "tag_age": 8,
            "reqs": {
                  "W": 15,
                  "S_val": 20,
                  "I": 35
            },
            "promo": "evt_farmer_promote_specialized"
      },
      {
            "level": 2,
            "tag": "career:farmer:cooperative",
            "title": "合作社负责人",
            "tag_age": 12,
            "reqs": {
                  "S_val": 40,
                  "W": 30,
                  "I": 50
            },
            "promo": "evt_farmer_promote_cooperative"
      },
      {
            "level": 3,
            "tag": "career:farmer:entrepreneur",
            "title": "农业企业家",
            "tag_age": 16,
            "reqs": {
                  "S_val": 60,
                  "W": 50,
                  "I": 60
            },
            "promo": "evt_farmer_promote_entrepreneur"
      }
],
  },
  "freelancer": {
    name: "\u81ea\u7531\u804c\u4e1a\u8005",
    stages: [
      {
            "level": 0,
            "tag": "career:freelancer:beginner",
            "title": "自由职业新手",
            "tag_age": 0,
            "reqs": {
                  "W": 10,
                  "T": 40
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:freelancer:established",
            "title": "知名自由职业者",
            "tag_age": 10,
            "reqs": {
                  "W": 30,
                  "S_val": 35,
                  "I": 50
            },
            "promo": "evt_freelancer_promote_established"
      }
],
  },
  "investment_banker": {
    name: "\u91d1\u878d\u6295\u8d44\u5bb6",
    stages: [
      {
            "level": 0,
            "tag": "career:investment_banker:analyst",
            "title": "分析师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 40,
                  "W": 25
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:investment_banker:associate",
            "title": "投资经理",
            "tag_age": 7,
            "reqs": {
                  "S_val": 55,
                  "W": 45,
                  "I": 45
            },
            "promo": "evt_banker_promote_associate"
      },
      {
            "level": 2,
            "tag": "career:investment_banker:md",
            "title": "董事总经理",
            "tag_age": 12,
            "reqs": {
                  "S_val": 75,
                  "W": 70,
                  "I": 60
            },
            "promo": "evt_banker_promote_md"
      },
      {
            "level": 3,
            "tag": "career:investment_banker:partner",
            "title": "基金合伙人",
            "tag_age": 16,
            "reqs": {
                  "S_val": 90,
                  "W": 90,
                  "I": 70
            },
            "promo": "evt_banker_promote_partner"
      }
],
  },
  "journalist": {
    name: "\u8bb0\u8005",
    stages: [
      {
            "level": 0,
            "tag": "career:journalist:intern",
            "title": "实习记者",
            "tag_age": 0,
            "reqs": {
                  "S_val": 25,
                  "I": 30
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:journalist:reporter",
            "title": "记者",
            "tag_age": 7,
            "reqs": {
                  "S_val": 40,
                  "I": 45,
                  "W": 20
            },
            "promo": "evt_journalist_promote_reporter"
      },
      {
            "level": 2,
            "tag": "career:journalist:senior_reporter",
            "title": "资深记者",
            "tag_age": 12,
            "reqs": {
                  "S_val": 60,
                  "I": 60,
                  "W": 35
            },
            "promo": "evt_journalist_promote_senior"
      },
      {
            "level": 3,
            "tag": "career:journalist:editor_in_chief",
            "title": "总编辑",
            "tag_age": 16,
            "reqs": {
                  "S_val": 80,
                  "I": 70,
                  "W": 55
            },
            "promo": "evt_journalist_promote_editor"
      }
],
  },
  "lawyer": {
    name: "\u5f8b\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:lawyer:intern",
            "title": "实习律师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 35,
                  "I": 35
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:lawyer:associate",
            "title": "执业律师",
            "tag_age": 8,
            "reqs": {
                  "S_val": 55,
                  "I": 50,
                  "W": 35
            },
            "promo": "evt_lawyer_promote_associate"
      },
      {
            "level": 2,
            "tag": "career:lawyer:partner",
            "title": "合伙人",
            "tag_age": 14,
            "reqs": {
                  "S_val": 75,
                  "W": 60,
                  "I": 65
            },
            "promo": "evt_lawyer_promote_partner"
      },
      {
            "level": 3,
            "tag": "career:lawyer:managing_partner",
            "title": "律所主任",
            "tag_age": 18,
            "reqs": {
                  "S_val": 90,
                  "W": 80,
                  "I": 75
            },
            "promo": "evt_lawyer_promote_managing"
      }
],
  },
  "pilot": {
    name: "\u98de\u884c\u5458",
    stages: [
      {
            "level": 0,
            "tag": "career:pilot:first_officer",
            "title": "副驾驶",
            "tag_age": 0,
            "reqs": {
                  "S_val": 40,
                  "T": 35
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:pilot:captain",
            "title": "机长",
            "tag_age": 10,
            "reqs": {
                  "S_val": 60,
                  "I": 55,
                  "W": 40
            },
            "promo": "evt_pilot_promote_captain"
      },
      {
            "level": 2,
            "tag": "career:pilot:check_captain",
            "title": "教员机长",
            "tag_age": 16,
            "reqs": {
                  "S_val": 78,
                  "W": 60,
                  "I": 65
            },
            "promo": "evt_pilot_promote_check"
      },
      {
            "level": 3,
            "tag": "career:pilot:chief_pilot",
            "title": "总飞行师",
            "tag_age": 22,
            "reqs": {
                  "S_val": 92,
                  "W": 80,
                  "I": 75
            },
            "promo": "evt_pilot_promote_chief"
      }
],
  },
  "police_officer": {
    name: "\u8b66\u5bdf",
    stages: [
      {
            "level": 0,
            "tag": "career:police_officer:probationary",
            "title": "见习警员",
            "tag_age": 0,
            "reqs": {
                  "T": 30,
                  "S_val": 25
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:police_officer:officer",
            "title": "警员",
            "tag_age": 8,
            "reqs": {
                  "S_val": 40,
                  "I": 45,
                  "T": 28
            },
            "promo": "evt_police_promote_officer"
      },
      {
            "level": 2,
            "tag": "career:police_officer:sergeant",
            "title": "警长",
            "tag_age": 12,
            "reqs": {
                  "S_val": 55,
                  "I": 55,
                  "W": 30
            },
            "promo": "evt_police_promote_sergeant"
      },
      {
            "level": 3,
            "tag": "career:police_officer:deputy_chief",
            "title": "副局长",
            "tag_age": 16,
            "reqs": {
                  "S_val": 70,
                  "I": 65,
                  "W": 45
            },
            "promo": "evt_police_promote_deputy"
      },
      {
            "level": 4,
            "tag": "career:police_officer:chief",
            "title": "局长",
            "tag_age": 20,
            "reqs": {
                  "S_val": 85,
                  "I": 75,
                  "W": 60
            },
            "promo": "evt_police_promote_chief"
      }
],
  },
  "professor": {
    name: "\u5927\u5b66\u6559\u6388",
    stages: [
      {
            "level": 0,
            "tag": "career:professor:assistant",
            "title": "助教",
            "tag_age": 0,
            "reqs": {
                  "S_val": 30,
                  "I": 40
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:professor:lecturer",
            "title": "讲师",
            "tag_age": 8,
            "reqs": {
                  "S_val": 50,
                  "I": 55,
                  "W": 20
            },
            "promo": "evt_professor_promote_lecturer"
      },
      {
            "level": 2,
            "tag": "career:professor:associate",
            "title": "副教授",
            "tag_age": 14,
            "reqs": {
                  "S_val": 70,
                  "I": 70,
                  "W": 40
            },
            "promo": "evt_professor_promote_associate"
      },
      {
            "level": 3,
            "tag": "career:professor:full",
            "title": "教授/学科带头人",
            "tag_age": 18,
            "reqs": {
                  "S_val": 88,
                  "I": 80,
                  "W": 55
            },
            "promo": "evt_professor_promote_full"
      }
],
  },
  "programmer": {
    name: "\u7a0b\u5e8f\u5458",
    stages: [
      {
            "level": 0,
            "tag": "career:programmer:junior",
            "title": "初级工程师",
            "tag_age": 0,
            "reqs": {
                  "W": 15,
                  "S_val": 20
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:programmer:senior",
            "title": "高级工程师",
            "tag_age": 8,
            "reqs": {
                  "W": 35,
                  "S_val": 40,
                  "I": 45
            },
            "promo": "evt_programmer_promote_senior"
      },
      {
            "level": 2,
            "tag": "career:programmer:architect",
            "title": "架构师/技术总监",
            "tag_age": 12,
            "reqs": {
                  "W": 55,
                  "S_val": 60,
                  "I": 55
            },
            "promo": "evt_programmer_promote_architect"
      }
],
  },
  "salesperson": {
    name: "\u9500\u552e",
    stages: [
      {
            "level": 0,
            "tag": "career:salesperson:representative",
            "title": "销售代表",
            "tag_age": 0,
            "reqs": {
                  "W": 10,
                  "S_val": 15
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:salesperson:supervisor",
            "title": "销售主管",
            "tag_age": 6,
            "reqs": {
                  "W": 25,
                  "S_val": 30,
                  "I": 35
            },
            "promo": "evt_sales_promote_supervisor"
      },
      {
            "level": 2,
            "tag": "career:salesperson:regional_manager",
            "title": "区域经理",
            "tag_age": 10,
            "reqs": {
                  "W": 45,
                  "S_val": 50,
                  "I": 50
            },
            "promo": "evt_sales_promote_regional"
      },
      {
            "level": 3,
            "tag": "career:salesperson:director",
            "title": "销售总监",
            "tag_age": 14,
            "reqs": {
                  "W": 70,
                  "S_val": 70,
                  "I": 60
            },
            "promo": "evt_sales_promote_director"
      }
],
  },
  "student": {
    name: "\u5b66\u751f",
    stages: [
      {
            "level": 0,
            "tag": "career:student:0",
            "title": "本科在读",
            "tag_age": 0,
            "reqs": {
                  "I": 30
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:student:1",
            "title": "硕士在读",
            "tag_age": 10,
            "reqs": {
                  "I": 50,
                  "S_val": 30
            },
            "promo": "evt_student_promote_master"
      },
      {
            "level": 2,
            "tag": "career:student:2",
            "title": "博士在读",
            "tag_age": 12,
            "reqs": {
                  "I": 65,
                  "S_val": 45
            },
            "promo": "evt_student_promote_doctor"
      }
],
  },
  "teacher": {
    name: "\u6559\u5e08",
    stages: [
      {
            "level": 0,
            "tag": "career:teacher:assistant",
            "title": "助理教师",
            "tag_age": 0,
            "reqs": {
                  "S_val": 20
            },
            "promo": ""
      },
      {
            "level": 1,
            "tag": "career:teacher:lecturer",
            "title": "讲师",
            "tag_age": 8,
            "reqs": {
                  "S_val": 35,
                  "I": 40
            },
            "promo": "evt_teacher_promote_lecturer"
      },
      {
            "level": 2,
            "tag": "career:teacher:senior",
            "title": "高级教师",
            "tag_age": 10,
            "reqs": {
                  "S_val": 50,
                  "I": 55
            },
            "promo": "evt_teacher_promote_senior"
      },
      {
            "level": 3,
            "tag": "career:teacher:expert",
            "title": "特级教师",
            "tag_age": 12,
            "reqs": {
                  "S_val": 65,
                  "I": 65
            },
            "promo": "evt_teacher_promote_expert"
      },
      {
            "level": 4,
            "tag": "career:teacher:principal",
            "title": "校长",
            "tag_age": 15,
            "reqs": {
                  "S_val": 80,
                  "I": 70,
                  "W": 50
            },
            "promo": "evt_teacher_promote_principal"
      }
],
  },
};