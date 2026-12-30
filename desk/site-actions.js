// No mutation tool is registered. User actions are handled by the reviewed desk UI.
export const source={};
export function registerActions(actions){
  for(const [name,description] of Object.entries({
    read_request:'Check the current sample pass, its displayed constraints and participating partner links.',
    read_hold_status:'Read actual reservation status for this sample pass.',
    evaluate_options:'Compare only verified current-turn offers with the inventory and attendance limits.'
  }))actions.register({name,description,effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:async()=>source[name]?.()||{ok:false,reason:'Open the event desk to use this action.'}});
}

