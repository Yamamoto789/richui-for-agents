  const plans=['linked','strategy'];
  if(!components.some(id=>plans.includes(id)||id==='brief')){
    if(fields.checks)delete fields.checks.items.properties.dependsOn;
  }else if(components.every(id=>plans.includes(id))){
    Object.assign(fields,structuredClone(linkedFields));
  }
