// A narrow parser for the afternoon event. The form shows all changes for approval.
export function readChanges(question,current){
  let deadline=current.deadline,budget=current.budget;
  const explicitTime=/\b(?:session|talk|presentation|deadline|presenting|present|start|starts|begin|begins|make my)\b/i;
  if(explicitTime.test(question)){
    const matches=[...question.matchAll(/\b(\d{1,2})(?::([0-5]\d))?\s*(p\.?m|a\.?m)\b|\b(1\d):([0-5]\d)\b/ig)];
    if(matches.length>1)return {error:'I found more than one time. Use Edit to choose the session start.'};
    if(matches.length){
      const [,h,m,suffix,h24,m24]=matches[0];
      const hours=h24?Number(h24):Number(h)%12+(/^p/i.test(suffix)?12:0);
      deadline=hours*60+Number(m24||m||0);
      if((h&&(+h<1||+h>12))||deadline<900||deadline>=1200)
        return {error:'The sample event accepts sessions from 3:00 pm through 7:59 pm. Use Edit to choose a time.'};
    }
  }
  const amounts=[...question.matchAll(/(?:₹\s*|\b(?:inr|rs\.?)\s*|\bbudget(?:\s+(?:of|is))?\s+)(\d[\d,]*(?:\.\d+)?)|\b(\d[\d,]*(?:\.\d+)?)\s*(?:rupees|inr|rs\b)/ig)];
  if(amounts.length>1)return {error:'Use Edit to set a single maximum budget for this pass.'};
  if(amounts.length){
    const value=Number((amounts[0][1]||amounts[0][2]).replaceAll(',',''));
    if(!Number.isInteger(value)||value>9999)return {error:'Use Edit to set a budget in whole rupees between ₹0 and ₹9,999.'};
    budget=value*100;
  }
  if(deadline!==current.deadline||budget!==current.budget)return {values:{...current,budget,deadline}};
  return {};
}

