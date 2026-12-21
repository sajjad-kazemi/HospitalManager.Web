"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { CalendarDate, PersianCalendar, today, parseDate as parseIsoDate, toCalendar } from "@internationalized/date";
import { normalizeSearch, persianDigits } from "@/lib/fa";
import { Button, Input } from "./primitives";
import { Dialog } from "./dialog";

const calendar = new PersianCalendar();
const months = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const weekdays = ["ش","ی","د","س","چ","پ","ج"];

function parseDate(text: string) {
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(normalizeSearch(text));
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new CalendarDate(calendar, year, month, day);
  // CalendarDate clamps overflowing fields. Typed dates must match exactly.
  return date.year === year && date.month === month && date.day === day ? date : null;
}

function displayDate(date: CalendarDate) {
  return persianDigits([date.year.toString().padStart(4,"0"), ...[date.month,date.day].map(n=>String(n).padStart(2,"0"))].join("/"));
}

export function PersianDateField({id,name,label,required=false,pastOnly=false,initialValue}: {
  id:string; name:string; label:string; required?:boolean; pastOnly?:boolean; initialValue?:string;
}) {
  const [text,setText] = useState(()=>initialValue ? displayDate(toCalendar(parseIsoDate(initialValue),calendar)) : "");
  const [touched,setTouched] = useState(false);
  const [month,setMonth] = useState<CalendarDate|null>(null);
  const now = toCalendar(today("Asia/Tehran"),calendar);
  const date = parseDate(text);
  const error = !text ? (required ? "تاریخ را وارد کنید." : "") :
    !date ? "تاریخ شمسی معتبر وارد کنید؛ مانند ۱۴۰۳/۰۱/۱۵." :
    pastOnly && date.compare(now)>0 ? "تاریخ تولد نمی‌تواند در آینده باشد." : "";
  function select(value:CalendarDate) {
    setText(displayDate(value));
    setTouched(false);
    setMonth(null);
  }
  return <div className="field persian-date">
    <Input id={id} label={label+" (شمسی)"} value={text} dir="ltr" required={required}
      placeholder="۱۴۰۳/۰۱/۱۵" autoComplete="off" maxLength={10}
      aria-invalid={touched && !!error} aria-describedby={touched && error ? id+"-error" : undefined}
      ref={input=>{input?.setCustomValidity(error);}}
      onInvalid={()=>setTouched(true)} onBlur={()=>setTouched(true)}
      onChange={event=>setText(persianDigits(normalizeSearch(event.target.value)))}
      controlAction={<Button size="icon" variant="ghost" icon={CalendarDays} aria-label={"تقویم "+label}
        aria-haspopup="dialog" onClick={()=>setMonth((date && !error ? date : now).set({day:1}))}/>}/>
    <input type="hidden" name={name} value={!error && date ? date.toString() : ""}/>
    {touched && error && <small id={id+"-error"} className="danger-text">{error}</small>}
    {month && <Dialog title={"انتخاب "+label} onClose={()=>setMonth(null)}>
      <div className="calendar-month">
        <Button size="icon" variant="ghost" icon={ChevronRight} aria-label="ماه قبل" onClick={()=>setMonth(month.subtract({months:1}))}/>
        <strong aria-live="polite">{months[month.month-1]} {persianDigits(month.year)}</strong>
        <Button size="icon" variant="ghost" icon={ChevronLeft} aria-label="ماه بعد"
          disabled={pastOnly && month.add({months:1}).compare(now)>0} onClick={()=>setMonth(month.add({months:1}))}/>
      </div>
      <div className="calendar-days">
        {weekdays.map(d=><span key={d}>{d}</span>)}
        {Array.from({length:(month.toDate("UTC").getUTCDay()+1)%7},(_,i)=><span key={"blank"+i}/>)}
        {Array.from({length:calendar.getDaysInMonth(month)},(_,i)=>{
          const day=month.set({day:i+1});
          return <button type="button" key={day.day} aria-label={displayDate(day)} aria-pressed={date?.compare(day)===0}
            aria-current={day.compare(now)===0?"date":undefined} disabled={pastOnly && day.compare(now)>0}
            onClick={()=>select(day)}>{persianDigits(day.day)}</button>;
        })}
      </div>
      <Button variant="outline" onClick={()=>select(now)}>امروز</Button>
    </Dialog>}
  </div>;
}
