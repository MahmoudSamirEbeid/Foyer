/* Where the owner lives: one city from a short list, chosen in Settings > Language & region.
   Used for weather and prayer times only. Foyer never asks the TV, the network or GPS where it is. */
import { S } from '../core/state.js';

export const COUNTRIES = {
  eg: { n: ['Egypt', 'مصر'], method: 'egypt', mn: ['Egyptian General Authority of Survey', 'الهيئة المصرية العامة للمساحة'] },
  sa: { n: ['Saudi Arabia', 'السعودية'], method: 'ummalqura', mn: ['Umm al-Qura, Makkah', 'تقويم أم القرى، مكة المكرمة'] },
  ae: { n: ['United Arab Emirates', 'الإمارات'], method: 'dubai', mn: ['UAE (Fajr and Isha at 18.2°)', 'الإمارات (الفجر والعشاء عند ١٨٫٢°)'] },
  qa: { n: ['Qatar', 'قطر'], method: 'qatar', mn: ['Qatar (Isha 90 minutes after Maghrib)', 'قطر (العشاء بعد المغرب بتسعين دقيقة)'] },
  kw: { n: ['Kuwait', 'الكويت'], method: 'kuwait', mn: ['Kuwait (Fajr 18°, Isha 17.5°)', 'الكويت (الفجر ١٨°، العشاء ١٧٫٥°)'] }
};

export const CITIES = [
  { id: 'cairo', cc: 'eg', n: ['Cairo', 'القاهرة'], lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo' },
  { id: 'alexandria', cc: 'eg', n: ['Alexandria', 'الإسكندرية'], lat: 31.2001, lon: 29.9187, tz: 'Africa/Cairo' },
  { id: 'portsaid', cc: 'eg', n: ['Port Said', 'بورسعيد'], lat: 31.2653, lon: 32.3019, tz: 'Africa/Cairo' },
  { id: 'hurghada', cc: 'eg', n: ['Hurghada', 'الغردقة'], lat: 27.2579, lon: 33.8116, tz: 'Africa/Cairo' },
  { id: 'luxor', cc: 'eg', n: ['Luxor', 'الأقصر'], lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo' },
  { id: 'aswan', cc: 'eg', n: ['Aswan', 'أسوان'], lat: 24.0889, lon: 32.8998, tz: 'Africa/Cairo' },
  { id: 'riyadh', cc: 'sa', n: ['Riyadh', 'الرياض'], lat: 24.7136, lon: 46.6753, tz: 'Asia/Riyadh' },
  { id: 'jeddah', cc: 'sa', n: ['Jeddah', 'جدة'], lat: 21.4858, lon: 39.1925, tz: 'Asia/Riyadh' },
  { id: 'makkah', cc: 'sa', n: ['Makkah', 'مكة المكرمة'], lat: 21.3891, lon: 39.8579, tz: 'Asia/Riyadh' },
  { id: 'dubai', cc: 'ae', n: ['Dubai', 'دبي'], lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai' },
  { id: 'abudhabi', cc: 'ae', n: ['Abu Dhabi', 'أبوظبي'], lat: 24.4539, lon: 54.3773, tz: 'Asia/Dubai' },
  { id: 'doha', cc: 'qa', n: ['Doha', 'الدوحة'], lat: 25.2854, lon: 51.531, tz: 'Asia/Qatar' },
  { id: 'kuwait', cc: 'kw', n: ['Kuwait City', 'مدينة الكويت'], lat: 29.3759, lon: 47.9774, tz: 'Asia/Kuwait' }
];

export const cityById = id => CITIES.find(c => c.id === id) || CITIES[0];
export const city = () => cityById(S.loc);
/* The place handed to the prayer engine: coordinates and the country's method */
export const place = (c = city()) => ({ lat: c.lat, lon: c.lon, method: COUNTRIES[c.cc].method });
export const methodName = (c = city()) => COUNTRIES[c.cc].mn;
