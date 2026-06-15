/**
 * (refactoring-v4) event-card — IQ依赖度 + 时间范围
 */
const { RISK_LABEL } = require('../../utils/constants')

function iqDepLabel(v){
  if(!v&&v!==0)return''
  if(v>=0.7)return'🔑 高智依赖'
  if(v>=0.3)return'📘 中智依赖'
  return'📖 低智依赖'
}

function timeRangeLabel(evt){
  const tc=evt.time_config
  if(tc)return tc.min_years.toFixed(1)+'~'+tc.max_years.toFixed(1)+'年 (建议'+tc.default_years.toFixed(1)+'年)'
  const t=evt.time_cost_years||0.4
  return (t*0.3).toFixed(1)+'~'+(t*3).toFixed(1)+'年 (建议'+t.toFixed(1)+'年)'
}

Component({
  properties:{
    event:{type:Object,value:{}},
    selected:{type:Boolean,value:false},
    disabled:{type:Boolean,value:false},
    compact:{type:Boolean,value:false},
  },
  data:{riskLabel:'',iqDepLabel:'',timeRange:'',iqDepPercent:0},
  observers:{
    'event'(evt){
      if(!evt||!evt.event_id)return
      const dep=evt.mechanics?.iq_dependency??evt.iq_dependency??0
      this.setData({
        riskLabel:RISK_LABEL[evt.risk_level]||'🟢 低风险',
        iqDepLabel:iqDepLabel(dep),
        iqDepPercent:Math.round(dep*100),
        timeRange:timeRangeLabel(evt),
      })
    },
  },
  methods:{
    onTap(){
      if(this.properties.disabled)return
      this.triggerEvent('select',{event:this.properties.event})
    },
  },
})
