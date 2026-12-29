      const actionLabels={
        confirmation:['Confirm','確認','确认'],approval:['Approval','審批','审批'],
        selection:['Selection','選擇','选择'],input:['Non-sensitive input','一般輸入','普通输入'],
        authentication:['Sign in through the host','請透過宿主登入','请通过宿主登录'],
        secureInput:['Use the host’s private prompt only','僅限宿主私密輸入','仅限宿主私密输入'],
        status:['Reported status','回報狀態','报告状态'],retry:['Retry','重試','重试']
      };
      lines.push(actionLabels[b.kind][en?0:view.locale==='zh-Hans'?2:1],b.detail,b.label,b.choices?.join(' / '),b.state,b.url);
