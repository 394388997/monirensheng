/**
 * (refactoring-v4) 开局设定 — 6滑块 + 雷达图 + 5段描述 + 预设动画
 */
const APP = getApp()

function randomName() { return '玩家' + String(Math.floor(Math.random() * 9000) + 1000) }

const DIMS = ['W','S_val','T','E','I','IQ']
const DIM_LABELS = {W:'财富',S_val:'社会',T:'时间',E:'情感',I:'认同',IQ:'智商'}
const DIM_ICONS = {W:'💰',S_val:'🌐',T:'⏰',E:'💕',I:'🧠',IQ:'📚'}

// 5段描述: 0-20/21-40/41-60/61-80/81-100
const STAGES = {
  W: [
    {name:'赤贫',advice:'举步维艰，每一分钱都要精打细算',hint:'W<20极易触发债务红线'},
    {name:'拮据',advice:'勉强温饱，偶尔有结余',hint:'投资事件需要W≥15'},
    {name:'温饱',advice:'够吃够用，生活稳定',hint:''},
    {name:'小康',advice:'有存款有投资，偶尔旅游',hint:''},
    {name:'富足',advice:'财务自由，不为钱发愁',hint:'被动收入可观'},
  ],
  S_val: [
    {name:'社会边缘',advice:'默默无闻，无人注意',hint:'社交事件受限'},
    {name:'默默无闻',advice:'邻里认识，同事知道你的名字',hint:''},
    {name:'体面',advice:'在单位里有点分量',hint:''},
    {name:'受尊敬',advice:'有一定的知名度和人脉',hint:'晋升事件可用'},
    {name:'举足轻重',advice:'行业领军，一呼百应',hint:'S≥80触发职业巅峰旁白'},
  ],
  T: [
    {name:'疲于奔命',advice:'周末都是奢望，被工作榨干',hint:'T<20触发过劳标签'},
    {name:'身不由己',advice:'朝九晚九，加班是常态',hint:''},
    {name:'朝九晚五',advice:'双休年假正常，生活规律',hint:''},
    {name:'张弛有度',advice:'工作时间灵活，有自己的空间',hint:''},
    {name:'时间自由',advice:'完全自主安排，工作<30h/周',hint:'T恢复加速'},
  ],
  E: [
    {name:'孤家寡人',advice:'一个人扛着整个世界',hint:'E<20触发孤独标签'},
    {name:'形单影只',advice:'不算亲密但不至于太糟',hint:''},
    {name:'普通交际',advice:'家庭和睦，有知心朋友',hint:''},
    {name:'温馨和睦',advice:'有坚实的后盾支持你',hint:''},
    {name:'情深义重',advice:'被爱包围，情感力量无穷',hint:'情感事件有加成'},
  ],
  I: [
    {name:'迷失自我',advice:'每天空虚，不知道自己想要什么',hint:'I<20触发认同危机标签'},
    {name:'茫然若失',advice:'随波逐流，不太确定方向',hint:''},
    {name:'平平淡淡',advice:'对自己有基本认知，不后悔',hint:''},
    {name:'自知之明',advice:'方向明确，充满自信',hint:''},
    {name:'了然于心',advice:'成为想成为的人，内心圆满',hint:'认同高时恢复加速'},
  ],
  IQ: [
    {name:'迟钝',advice:'学东西慢但不代表不行',hint:'暴击概率≈0%'},
    {name:'平庸',advice:'正常水平，大多数人都在这里',hint:'暴击概率较低'},
    {name:'聪慧',advice:'理解力比多数人强',hint:'暴击概率正常'},
    {name:'睿智',advice:'洞察事物本质，触类旁通',hint:'暴击概率较高'},
    {name:'天才',advice:'你的智商碾压99%的人',hint:'暴击概率最大'},
  ],
}

const PRESETS = {
  wealthy:{W:65,S_val:60,T:55,E:50,I:55,IQ:55},
  middle:{W:50,S_val:50,T:50,E:55,I:50,IQ:50},
  working:{W:35,S_val:40,T:45,E:55,I:50,IQ:45},
  rural:{W:25,S_val:30,T:50,E:60,I:50,IQ:40},
  hard:{W:15,S_val:20,T:40,E:55,I:55,IQ:45},
}

function stageIdx(v){return v<=20?0:v<=40?1:v<=60?2:v<=80?3:4}

Page({
  data:{
    name:'',
    sliders:{},
    selPreset:'',
    radarReady:false,
  },

  onLoad(){
    const sliders={}
    for(const d of DIMS){
      const v=50,si=stageIdx(v)
      sliders[d]={v,stage:STAGES[d][si],icon:DIM_ICONS[d],label:DIM_LABELS[d]}
    }
    this.setData({sliders,name:randomName()})
    setTimeout(()=>this.drawRadar(),500)
  },

  onNameInput(e){this.setData({name:e.detail.value})},
  onRandomName(){this.setData({name:randomName()})},

  onSliderChange(e){
    const d=e.currentTarget.dataset.dim,v=e.detail.value,si=stageIdx(v)
    this.setData({[`sliders.${d}.v`]:v,[`sliders.${d}.stage`]:STAGES[d][si],selPreset:''})
    this.drawRadar()
  },

  onPreset(e){
    const k=e.currentTarget.dataset.p,sliders={...this.data.sliders}
    for(const d in PRESETS[k]){
      const v=PRESETS[k][d],si=stageIdx(v)
      sliders[d]={v,stage:STAGES[d][si],icon:DIM_ICONS[d],label:DIM_LABELS[d]}
    }
    this.setData({sliders,selPreset:k})
    this.drawRadar()
  },

  onRandom(){
    const sliders={...this.data.sliders}
    for(const d of DIMS){
      const v=10+Math.floor(Math.random()*81),si=stageIdx(v)
      sliders[d]={v,stage:STAGES[d][si],icon:DIM_ICONS[d],label:DIM_LABELS[d]}
    }
    this.setData({sliders,selPreset:''})
    this.drawRadar()
  },

  /** (refactoring-v4) Canvas雷达图 */
  drawRadar(){
    const ctx=wx.createCanvasContext('radarCanvas',this)
    if(!ctx)return
    const s=this.data.sliders
    const cx=120,cy=120,r=90,n=DIMS.length
    ctx.clearRect(0,0,240,240)

    // 背景网格
    for(let i=1;i<=5;i++){
      const rr=r*i/5
      ctx.beginPath()
      for(let j=0;j<n;j++){
        const a=Math.PI*2*j/n-Math.PI/2
        const x=cx+rr*Math.cos(a),y=cy+rr*Math.sin(a)
        j===0?ctx.moveTo(x,y):ctx.lineTo(x,y)
      }
      ctx.closePath();ctx.setStrokeStyle('#2a2a4a');ctx.stroke()
    }
    // 轴线
    for(let j=0;j<n;j++){
      const a=Math.PI*2*j/n-Math.PI/2
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))
      ctx.setStrokeStyle('#2a2a4a');ctx.stroke()
    }

    // 数据面积
    ctx.beginPath()
    for(let j=0;j<n;j++){
      const d=DIMS[j],v=(s[d]?.v||50)/100,rr=v*r
      const a=Math.PI*2*j/n-Math.PI/2
      const x=cx+rr*Math.cos(a),y=cy+rr*Math.sin(a)
      j===0?ctx.moveTo(x,y):ctx.lineTo(x,y)
    }
    ctx.closePath()
    ctx.setFillStyle('rgba(233,69,96,0.3)');ctx.fill()
    ctx.setStrokeStyle('#e94560');ctx.setLineWidth(2);ctx.stroke()

    // 数据点+标签
    for(let j=0;j<n;j++){
      const d=DIMS[j],v=(s[d]?.v||50)/100,rr=v*r
      const a=Math.PI*2*j/n-Math.PI/2
      const x=cx+rr*Math.cos(a),y=cy+rr*Math.sin(a)
      ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2)
      ctx.setFillStyle('#e94560');ctx.fill()
      // 标签
      const lx=cx+(r+15)*Math.cos(a),ly=cy+(r+15)*Math.sin(a)
      ctx.setFillStyle('#e0e0e0');ctx.setFontSize(11);ctx.setTextAlign('center')
      ctx.fillText(DIM_LABELS[d],lx,ly)
    }

    ctx.draw()
  },

  /** 智能解读 */
  getInsight(){
    const s=this.data.sliders
    const avgW=(s.W.v+s.S_val.v)/2
    const avgIQ=s.IQ.v
    if(avgIQ>70&&avgW<30)return '高智商低起点型：凭借聪明才智白手起家'
    if(avgIQ>70&&avgW>60)return '天之骄子型：高智商+好出身，人生开局极佳'
    if(s.T.v>70&&s.E.v>70)return '生活平衡型：时间自由+情感充裕'
    if(s.W.v<20)return '极限挑战型：赤贫开局，每一步都是逆袭'
    return '均衡发展型：各方面条件中等'
  },

  onStart(){
    if(!this.data.name||this.data.name.length<2){wx.showToast({title:'请输入2-8字角色名',icon:'none'});return}
    const sv={};for(const d of DIMS)sv[d]=this.data.sliders[d].v
    wx.request({url:`${APP.globalData.apiBase}/game/new`,method:'POST',
      data:{character_name:this.data.name,background:'middle',s_vector:sv},
      success(r){APP.globalData.gameId=r.data.game_id;APP.globalData.gameState=r.data.state;wx.navigateTo({url:'/pages/gaokao/gaokao'})},
      fail(){wx.showToast({title:'网络错误',icon:'none'})},
    })
  },
})
