// The same inventory, approvals and conflict handling with no print-specific fields.
export const workshop={
  seed:()=>({
    passes:[{id:'morning',constraints:{level:2,ranking:['labA','labB']}},
            {id:'afternoon',constraints:{level:1,ranking:['labC']}}],
    slots:[{id:'labA',provider:'design',terms:{minLevel:1}},
           {id:'labB',provider:'systems',terms:{minLevel:2}},
           {id:'labC',provider:'design',terms:{minLevel:1}}]
  }),
  evaluate({constraints:c},{id,terms}){
    const cost=c.ranking.indexOf(id);
    return {cost,reason:cost<0?'time_block':c.level<terms.minLevel?'level':null};
  }
};

