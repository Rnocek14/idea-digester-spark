export function scheduleOptions(body: unknown,scheduled: boolean){
  const value=body&&typeof body==="object"?body as Record<string,unknown>:{};
  return {
    authProbe:value["auth_probe"]===true,
    force:!scheduled&&value["force"]===true,
    sendNow:!scheduled&&value["sendNow"]===true,
  };
}
