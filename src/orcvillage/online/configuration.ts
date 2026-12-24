export function developmentLoginEnabled(){
  return import.meta.env.VITE_BLACKROOT_DEV_LOGIN==='true'&&
    (import.meta.env.VITE_BLACKROOT_ENV??'development')==='development'&&
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
}
