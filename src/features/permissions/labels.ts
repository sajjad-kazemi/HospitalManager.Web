export const groups: Record<string,string> = {patients:"بیماران",admissions:"پذیرش",records:"پروندهٔ پزشکی",departments:"بخش‌های بیمارستان",
  transfers:"انتقال",discharges:"ترخیص",employees:"کارکنان",menu:"منوی سامانه"};
const actions: Record<string,string> = {read:"مشاهده",create:"ثبت",edit:"ویرایش",assign:"تخصیص بخش",request:"درخواست",
  approve:"تأیید",reject:"رد",complete:"تکمیل",deactivate:"غیرفعال‌سازی",restore:"بازیابی",assignRoles:"اختصاص نقش",manage:"مدیریت"};
export function permissionLabel(key:string) {
  const [group,action]=key.split(".");
  return (actions[action] ?? action)+" "+(groups[group] ?? group);
}
