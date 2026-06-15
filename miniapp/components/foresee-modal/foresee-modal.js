/**
 * (refactoring-v4) 推演弹窗 — 三要素(投入度/时长/暴击) + 仪表盘
 * (v5) 毕业季拦截：学生选非毕业事件时，超限封顶 + 横幅引导
 */
const APP=getApp()

function critBolts(baseRate){
  if(!baseRate||baseRate<=0)return 0
  if(baseRate<0.15)return 1
  if(baseRate<0.35)return 2
  if(baseRate<0.6)return 3
  if(baseRate<0.9)return 4
  return 5
}

Component({
  properties:{visible:{type:Boolean,value:false},event:{type:Object,value:null}},
  data:{
    effort:0.5,timeYrs:0.4,tMin:0.1,tMax:1.2,tDef:0.4,
    foresee:null,loading:false,tDesc:'按计划进行',tColor:'#4fc3f7',
    ratePercent:'50%',rateColor:'#ffa726',
    critPreview:null,critBolts:0,
    dimKeys:['W','S_val','T','E','I'],
    dimIcons:{W:'💰',S_val:'🌐',T:'⏰',E:'💕',I:'🧠'},
    // (v5) 毕业季拦截
    gradInfo:null,
    showGradBanner:false,
  },

  observers:{'event'(e){
    if(!e)return;const tc=e.time_config||{}
    const tDef=tc.default_years||0.4
    // 重置封顶 — _applyGradCap 会在 fetch 成功后再调整
    this.setData({
      tMin:tc.min_years||0.1,tMax:tc.max_years||1.2,tDef,
      timeYrs:tDef,effort:0.5,tDesc:'按计划进行',tColor:'#4fc3f7',
      gradInfo:null,showGradBanner:false,
    });this.fetch()
  }},

  fetch(){
    clearTimeout(this._t);this._t=setTimeout(()=>{
      this.setData({loading:true})
      wx.request({url:`${APP.globalData.apiBase}/game/step/foresee`,method:'POST',
        data:{game_id:APP.globalData.gameId,event_id:this.data.event.event_id,
          effort:this.data.effort,time_years:this.data.timeYrs},
        success:r=>{
          const d=r.data
          const rate=d.success_rate||0
          let rateColor='#e94560';if(rate>0.7)rateColor='#53d397';else if(rate>0.4)rateColor='#ffa726'
          const cp=d.crit_preview||null

          // (v5) 毕业季拦截
          const gi=d.graduation_info||null
          this.setData({
            foresee:d,loading:false,
            ratePercent:Math.round(rate*100)+'%',rateColor,
            critPreview:cp,critBolts:critBolts(cp?.base_rate||0),
            gradInfo:gi,
          })
          if(gi) this._applyGradCap(gi)
        },fail:()=>this.setData({loading:false})})
    },300)},

  /**
   * (v5) 应用毕业季封顶
   */
  _applyGradCap(gi){
    if(!gi.would_overshoot) return
    const capped=gi.max_allowed_time||0.1
    const newTMax=Math.max(0.1, capped)
    let newTime=this.data.timeYrs
    let capped_now=false
    if(newTime > capped){
      newTime=capped
      capped_now=true
    }
    this.setData({
      tMax:newTMax,
      timeYrs:newTime,
      showGradBanner:true,
      tDesc:capped_now ? '毕业季封顶，刚好毕业' : '即将毕业，注意年限',
      tColor:'#ffa726',
    })
    // 如果时间被改了，需要重新 fetch 一次（因为 time 变了，rate 也会变）
    if(capped_now) this.fetch()
  },

  onEffortChange(e){this.setData({effort:parseFloat(e.detail.value)});this.fetch()},

  onTimeChange(e){
    const v=parseFloat(e.detail.value),d=this.data.tDef
    let td='按计划进行',tc='#4fc3f7'

    // (v5) 毕业季封顶区间特殊文案
    if(this.data.showGradBanner && v >= this.data.tMax - 0.02){
      td='刚好在毕业年限内';tc='#ffa726'
    }else if(v<d*0.7){td='极限压缩，风险极高';tc='#e94560'}
    else if(v<d){td='仓促应对，可能翻车';tc='#ffa726'}
    else if(v>d*1.8){td='充分投入，力求完美';tc='#53d397'}
    else if(v>d){td='从容准备，稳扎稳打';tc='#53d397'}
    this.setData({timeYrs:v,tDesc:td,tColor:tc});this.fetch()
  },

  onConfirm(){this.triggerEvent('confirm',{
    event_id:this.data.event.event_id,effort:this.data.effort,time_years:this.data.timeYrs
  })},
  onClose(){this.triggerEvent('close')},
})
