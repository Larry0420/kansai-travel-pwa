import React, { useState } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Coins,
  Calculator,
  CloudSnow,
  PhoneCall,
  Ticket,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import {
  BudgetLineItem,
  ChecklistItem,
  EmergencyContact,
  FlightBooking,
  HotelBooking,
  PassRecommendation,
  WeatherRegionInfo,
} from '../types/trip';
import { CustomChecklistItem, ExpenseEntry } from '../utils/storage';

interface ToolsViewProps {
  checklists: ChecklistItem[];
  customChecklists: CustomChecklistItem[];
  checkedItems: Record<string, boolean>;
  onToggleChecklist: (id: string) => void;
  onAddChecklist: (group: 'pretrip' | 'packing' | 'departure', text: string) => void;
  onRemoveCustomChecklist: (id: string) => void;
  budgetItems: BudgetLineItem[];
  budgetSummaryNote: string;
  passRecommendations: PassRecommendation[];
  flights: FlightBooking[];
  hotel: HotelBooking;
  exchangeRate: number;
  onChangeExchangeRate: (rate: number) => void;
  expenses: ExpenseEntry[];
  onAddExpense: (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => void;
  onRemoveExpense: (id: string) => void;
  weather: WeatherRegionInfo[];
  emergencyContacts: EmergencyContact[];
}

type ToolSubTab = 'checklist' | 'budget' | 'weather' | 'emergency';

export const ToolsView: React.FC<ToolsViewProps> = ({
  checklists,
  customChecklists,
  checkedItems,
  onToggleChecklist,
  onAddChecklist,
  onRemoveCustomChecklist,
  budgetItems,
  budgetSummaryNote,
  passRecommendations,
  flights,
  hotel,
  exchangeRate,
  onChangeExchangeRate,
  expenses,
  onAddExpense,
  onRemoveExpense,
  weather,
  emergencyContacts,
}) => {
  const [subTab, setSubTab] = useState<ToolSubTab>('checklist');

  // Checklist add state
  const [newTaskGroup, setNewTaskGroup] = useState<'pretrip' | 'packing' | 'departure'>('packing');
  const [newTaskText, setNewTaskText] = useState('');

  // Currency converter state
  const [jpyInput, setJpyInput] = useState('1550');
  const [hkdInput, setHkdInput] = useState(() => (1550 * exchangeRate).toFixed(1));

  // Personal expense form state
  const [expDay, setExpDay] = useState(1);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState<'JPY' | 'HKD'>('JPY');
  const [expCat, setExpCat] = useState<ExpenseEntry['category']>('food');

  const handleJpyChange = (val: string) => {
    setJpyInput(val);
    const num = parseFloat(val);
    setHkdInput(Number.isFinite(num) ? (num * exchangeRate).toFixed(1) : '');
  };

  const handleHkdChange = (val: string) => {
    setHkdInput(val);
    const num = parseFloat(val);
    setJpyInput(Number.isFinite(num) && exchangeRate > 0 ? Math.round(num / exchangeRate).toString() : '');
  };

  // Budget Totals Calculation
  const localMinJpy = budgetItems.reduce((acc, i) => acc + i.minJpy, 0);
  const localMaxJpy = budgetItems.reduce((acc, i) => acc + i.maxJpy, 0);
  const hotelCostHkd = hotel.actualPaidHkd ?? hotel.displayPriceHkd;
  const flightCostHkd = flights.reduce(
    (acc, f) => acc + (f.actualPaidHkd ?? f.displayPriceHkd),
    0
  );
  const localMinHkd = Math.round(localMinJpy * exchangeRate);
  const localMaxHkd = Math.round(localMaxJpy * exchangeRate);
  const totalMinHkd = hotelCostHkd + flightCostHkd + localMinHkd;
  const totalMaxHkd = hotelCostHkd + flightCostHkd + localMaxHkd;

  const personalSpentHkd = expenses.reduce(
    (acc, e) => acc + (e.currency === 'HKD' ? e.amount : e.amount * exchangeRate),
    0
  );

  // Checklist counts
  const allCheckItems = [
    ...checklists.map((c) => ({ ...c, isCustom: false })),
    ...customChecklists.map((c) => ({ ...c, priority: 'normal' as const, isCustom: true })),
  ];
  const completedCount = allCheckItems.filter((i) => checkedItems[i.id]).length;

  const groupMeta: { key: 'pretrip' | 'packing' | 'departure'; title: string }[] = [
    { key: 'pretrip', title: '1. 出發前核對清單' },
    { key: 'packing', title: '2. 12 月衣物與隨身裝備' },
    { key: 'departure', title: '3. 六甲應變與 12/5 離境準備' },
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* Sub-tab Pills */}
      <div className="sticky top-[57px] z-20 bg-[#F8F6F1]/95 backdrop-blur-sm -mx-4 px-4 py-2.5 border-b border-[#E2DDD2]">
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'checklist', label: '清單', icon: CheckSquare },
            { id: 'budget', label: '預算換算', icon: Coins },
            { id: 'weather', label: '天氣穿搭', icon: CloudSnow },
            { id: 'emergency', label: '緊急聯絡', icon: PhoneCall },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as ToolSubTab)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-xs font-extrabold border transition-colors ${
                  active
                    ? 'bg-[#1B365D] text-white border-[#1B365D] shadow-xs'
                    : 'bg-white text-[#334155] border-[#D8D2C5] hover:bg-[#F3EFE6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. CHECKLISTS */}
      {subTab === 'checklist' && (
        <div className="space-y-4">
          {/* Progress Summary */}
          <div className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#141E2E]">準備進度</span>
              <span className="text-[#2A6F4E]">
                {completedCount} / {allCheckItems.length} 已完成
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#ECE7DC] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2A6F4E] transition-all duration-300"
                style={{
                  width: `${
                    allCheckItems.length ? Math.round((completedCount / allCheckItems.length) * 100) : 0
                  }%`,
                }}
              />
            </div>

            {/* Quick Add Custom Checklist Item */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskText.trim()) return;
                onAddChecklist(newTaskGroup, newTaskText);
                setNewTaskText('');
              }}
              className="flex flex-wrap gap-2 pt-2 border-t border-[#F0ECE3]"
            >
              <select
                value={newTaskGroup}
                onChange={(e) => setNewTaskGroup(e.target.value as 'pretrip' | 'packing' | 'departure')}
                className="px-2 py-2 rounded-xl border border-[#D8D2C5] bg-[#FAF8F4] text-xs font-bold"
              >
                <option value="pretrip">出發前</option>
                <option value="packing">衣物裝備</option>
                <option value="departure">離境返港</option>
              </select>
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="新增自訂檢查項目（例如：行動電源、轉換插）..."
                className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-[#D8D2C5] bg-white text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#1B365D] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> 加入
              </button>
            </form>
          </div>

          {groupMeta.map((grp) => {
            const items = allCheckItems.filter((i) => i.group === grp.key);
            return (
              <div
                key={grp.key}
                className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs space-y-2"
              >
                <h3 className="text-sm font-extrabold text-[#141E2E] px-1">{grp.title}</h3>
                <div className="space-y-1.5">
                  {items.map((item) => {
                    const checked = Boolean(checkedItems[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                          checked
                            ? 'bg-[#F3FAF6] border-[#BBE5CD]'
                            : 'bg-[#FAF8F4] border-[#E5E0D5]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleChecklist(item.id)}
                          className="flex-1 flex items-start gap-2.5 text-left"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#2A6F4E] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-bold leading-snug ${
                                checked ? 'line-through text-[#64748B]' : 'text-[#141E2E]'
                              }`}
                            >
                              {item.text}
                              {item.priority === 'high' && !checked && (
                                <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[10px] rounded bg-[#FEE2E2] text-[#991B1B] font-extrabold">
                                  重點
                                </span>
                              )}
                            </div>
                            {item.detail && (
                              <div className="text-[11px] text-[#546070] mt-0.5">{item.detail}</div>
                            )}
                          </div>
                        </button>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomChecklist(item.id)}
                            className="p-1 text-[#94A3B8] hover:text-[#DC2626]"
                            aria-label="刪除項目"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. BUDGET & CURRENCY */}
      {subTab === 'budget' && (
        <div className="space-y-4">
          {/* Quick JPY <-> HKD Converter */}
          <div className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#1B365D]" />
                日圓 ↔ 港幣即時換算
              </h3>
              <label className="flex items-center gap-1 text-[11px] font-bold text-[#475569]">
                <span>¥100 ≈ HK$</span>
                <input
                  type="number"
                  step="0.05"
                  value={(exchangeRate * 100).toFixed(2)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v) && v > 0) onChangeExchangeRate(v / 100);
                  }}
                  className="w-14 px-1.5 py-1 rounded-lg border border-[#D8D2C5] text-right font-mono bg-[#FAF8F4]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="bg-[#FAF8F4] border border-[#E2DDD2] rounded-xl p-2.5">
                <span className="text-[11px] font-bold text-[#64748B] block">日圓 (JPY ¥)</span>
                <input
                  type="number"
                  value={jpyInput}
                  onChange={(e) => handleJpyChange(e.target.value)}
                  className="w-full text-lg font-black text-[#141E2E] bg-transparent focus:outline-none mt-0.5"
                />
              </label>
              <label className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-2.5">
                <span className="text-[11px] font-bold text-[#1E40AF] block">港幣 (HK$)</span>
                <input
                  type="number"
                  value={hkdInput}
                  onChange={(e) => handleHkdChange(e.target.value)}
                  className="w-full text-lg font-black text-[#1B365D] bg-transparent focus:outline-none mt-0.5"
                />
              </label>
            </div>
          </div>

          {/* Total Budget Overview */}
          <div className="bg-[#1B365D] text-white rounded-2xl p-4 shadow-sm space-y-2">
            <div className="text-xs text-blue-200 font-semibold">一人旅程預算總覽（6日5夜）</div>
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <div className="text-2xl font-black">
                HK${totalMinHkd.toLocaleString()}–{totalMaxHkd.toLocaleString()}
              </div>
              <div className="text-xs bg-white/15 px-2.5 py-1 rounded-full font-bold">
                當地開支 ¥{localMinJpy.toLocaleString()}–{localMaxJpy.toLocaleString()}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-xs">
              <div>
                <div className="text-blue-200 text-[11px]">機票（兩程）</div>
                <div className="font-bold">HK${flightCostHkd}</div>
              </div>
              <div>
                <div className="text-blue-200 text-[11px]">住宿（5晚）</div>
                <div className="font-bold">HK${hotelCostHkd}</div>
              </div>
              <div>
                <div className="text-blue-200 text-[11px]">日本當地</div>
                <div className="font-bold">
                  HK${localMinHkd}–{localMaxHkd}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-blue-100/90 leading-relaxed pt-1">{budgetSummaryNote}</p>
          </div>

          {/* Budget Breakdown Table */}
          <div className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs space-y-2">
            <h3 className="text-sm font-extrabold text-[#141E2E]">分項預算明細</h3>
            <div className="divide-y divide-[#F0ECE3]">
              {budgetItems.map((item) => {
                const amountLabel =
                  item.fixedHkd !== undefined
                    ? `HK$${item.fixedHkd}`
                    : item.minJpy === item.maxJpy
                      ? `¥${item.minJpy.toLocaleString()} (約 HK$${Math.round(item.minJpy * exchangeRate)})`
                      : `¥${item.minJpy.toLocaleString()}–${item.maxJpy.toLocaleString()}`;
                return (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-[#141E2E]">{item.label}</div>
                      <div className="text-[11px] text-[#546070] mt-0.5">{item.notes}</div>
                    </div>
                    <div className="shrink-0 font-extrabold text-[#1B365D] text-right">
                      {amountLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personal Expense Tracker */}
          <div className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#141E2E]">隨行實際開支記帳</h3>
              <span className="text-xs font-extrabold text-[#C83E2B]">
                已記帳：HK${personalSpentHkd.toFixed(1)}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = parseFloat(expAmount);
                if (!expTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
                onAddExpense({
                  dayNumber: expDay,
                  title: expTitle.trim(),
                  amount: amt,
                  currency: expCurrency,
                  category: expCat,
                });
                setExpTitle('');
                setExpAmount('');
              }}
              className="grid grid-cols-2 gap-2 text-xs"
            >
              <select
                value={expDay}
                onChange={(e) => setExpDay(Number(e.target.value))}
                className="px-2.5 py-2 rounded-xl border border-[#D8D2C5] bg-[#FAF8F4] font-bold"
              >
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    Day {d}
                  </option>
                ))}
              </select>
              <select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value as ExpenseEntry['category'])}
                className="px-2.5 py-2 rounded-xl border border-[#D8D2C5] bg-[#FAF8F4] font-bold"
              >
                <option value="food">餐飲</option>
                <option value="transit">交通</option>
                <option value="admission">門票</option>
                <option value="shopping">手信</option>
                <option value="other">其他</option>
              </select>
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="項目名稱（例如：串炸達摩）"
                className="col-span-2 px-3 py-2 rounded-xl border border-[#D8D2C5]"
              />
              <div className="flex gap-1.5 col-span-2">
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="金額"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#D8D2C5]"
                />
                <select
                  value={expCurrency}
                  onChange={(e) => setExpCurrency(e.target.value as 'JPY' | 'HKD')}
                  className="px-2.5 py-2 rounded-xl border border-[#D8D2C5] bg-[#FAF8F4] font-bold"
                >
                  <option value="JPY">JPY ¥</option>
                  <option value="HKD">HKD $</option>
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#1B365D] text-white font-bold"
                >
                  記一筆
                </button>
              </div>
            </form>

            {expenses.length > 0 && (
              <div className="divide-y divide-[#F0ECE3] pt-1">
                {expenses.map((exp) => (
                  <div key={exp.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[#1B365D] mr-1.5">D{exp.dayNumber}</span>
                      <span className="font-bold text-[#141E2E]">{exp.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-[#141E2E]">
                        {exp.currency === 'JPY' ? `¥${exp.amount}` : `HK$${exp.amount}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveExpense(exp.id)}
                        className="text-[#94A3B8] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Klook / KKday Pass Evaluator */}
          <div className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
              <Ticket className="w-4 h-4 text-[#C83E2B]" />
              Klook／KKday 交通券評估結論
            </h3>
            <div className="space-y-2">
              {passRecommendations.map((p) => {
                const badge =
                  p.verdict === 'recommended'
                    ? {
                        cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                        Icon: CheckCircle2,
                      }
                    : p.verdict === 'conditional'
                      ? {
                          cls: 'bg-amber-100 text-amber-900 border-amber-300',
                          Icon: AlertCircle,
                        }
                      : {
                          cls: 'bg-red-100 text-red-800 border-red-300',
                          Icon: XCircle,
                        };
                const StatusIcon = badge.Icon;
                return (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-xl border border-[#E5E0D5] bg-[#FAF8F4] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-[#141E2E]">{p.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {p.verdictLabel}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#1B365D]">{p.priceInfo}</div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">{p.reason}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. WEATHER & CLOTHING */}
      {subTab === 'weather' && (
        <div className="space-y-3">
          <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-2xl p-3.5 text-xs text-[#9A3412] leading-relaxed">
            <span className="font-extrabold block mb-0.5">12 月初關西穿衣總原則：洋蔥式穿法</span>
            整體乾燥多晴、日夜溫差大，而日本電車同室內暖氣極足，務必分層穿著方便隨時穿脫。
          </div>

          {weather.map((w) => (
            <div
              key={w.id}
              className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-[#141E2E]">{w.region}</h3>
                  {w.elevation && (
                    <span className="text-[11px] font-bold text-[#C83E2B]">{w.elevation}</span>
                  )}
                </div>
                <span className="px-3 py-1 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-sm font-black text-[#1B365D]">
                  {w.tempRange}
                </span>
              </div>
              <p className="text-xs text-[#475569]">{w.conditions}</p>
              <div className="bg-[#FAF8F4] border border-[#E5E0D5] rounded-xl p-2.5 text-xs text-[#141E2E]">
                <span className="font-bold text-[#2A6F4E]">穿著建議：</span>
                {w.clothingAdvice}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. EMERGENCY CONTACTS */}
      {subTab === 'emergency' && (
        <div className="space-y-3">
          {/* Hotel Quick Card */}
          <div className="bg-[#FEF0E8] border border-[#F6C8AF] rounded-2xl p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-[#9A3412]">入住酒店資訊（供的士司機／緊急聯絡）</div>
            <div className="text-sm font-extrabold text-[#141E2E]">{hotel.name}</div>
            <div className="text-xs text-[#475569]">{hotel.addressDisplay}</div>
            <div className="flex items-center justify-between pt-1 text-xs">
              <span>確認碼：{hotel.confirmationCode || '未填入'}</span>
              {hotel.contactPhone ? (
                <a
                  href={`tel:${hotel.contactPhone}`}
                  className="px-3 py-1.5 rounded-lg bg-[#7C2D12] text-white font-bold"
                >
                  致電酒店
                </a>
              ) : (
                <span className="text-[#9A3412] font-semibold">可於「預訂」頁補充酒店電話</span>
              )}
            </div>
          </div>

          {emergencyContacts.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#141E2E]">{c.label}</div>
                <div className="text-[11px] text-[#64748B]">{c.sublabel}</div>
                <div className="text-[11px] text-[#2A6F4E] font-semibold mt-0.5">{c.hours}</div>
                {c.notes && <div className="text-[11px] text-[#475569] mt-0.5">{c.notes}</div>}
              </div>
              <a
                href={`tel:${c.phone.replace(/\s+/g, '')}`}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold ${
                  c.category === 'emergency'
                    ? 'bg-[#C83E2B] text-white'
                    : 'bg-[#1B365D] text-white'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                {c.phone}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
