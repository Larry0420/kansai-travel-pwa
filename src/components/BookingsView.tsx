import React, { useState } from 'react';
import {
  Search,
  Plane,
  BedDouble,
  Copy,
  Check,
  Edit3,
  Save,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Smartphone,
  MapPin,
  CheckCircle2,
  X,
} from 'lucide-react';
import { FlightBooking, HotelBooking, OfflineAssetDoc } from '../types/trip';

interface BookingsViewProps {
  flights: FlightBooking[];
  hotel: HotelBooking;
  simStatus: string;
  offlineAssets: OfflineAssetDoc[];
  onUpdateFlight: (id: string, patch: Partial<FlightBooking>) => void;
  onUpdateHotel: (patch: Partial<HotelBooking>) => void;
  onOpenOfflineAsset: (path: string, title: string) => void;
  onLocateHotelOnMap: () => void;
}

export const BookingsView: React.FC<BookingsViewProps> = ({
  flights,
  hotel,
  simStatus,
  offlineAssets,
  onUpdateFlight,
  onUpdateHotel,
  onOpenOfflineAsset,
  onLocateHotelOnMap,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingFlightId, setEditingFlightId] = useState<string | null>(null);
  const [editingHotel, setEditingHotel] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();

  const copyValue = (key: string, val: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const filteredFlights = flights.filter((f) => {
    if (!q) return true;
    return [
      f.flightNumber,
      f.airline,
      f.pnrCode,
      f.ticketNumber,
      f.departAirport,
      f.arriveAirport,
      ...f.notes,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const hotelMatches =
    !q ||
    [
      hotel.name,
      hotel.nameJp,
      hotel.sourcePlatform,
      hotel.listingId,
      hotel.confirmationCode,
      hotel.addressDisplay,
      hotel.contactPhone,
      ...hotel.stationAccess.map((s) => `${s.station} ${s.exit}`),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);

  const filteredAssets = offlineAssets.filter((a) => {
    if (!q) return true;
    return `${a.title} ${a.subtitle}`.toLowerCase().includes(q);
  });

  const simMatches =
    !q || `${simStatus} sim visit japan web 護照`.toLowerCase().includes(q);

  return (
    <div className="space-y-4 pb-6">
      {/* Quick Search Bar */}
      <div className="sticky top-[57px] z-20 bg-[#F8F6F1]/95 backdrop-blur-sm -mx-4 px-4 py-2.5 border-b border-[#E2DDD2]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="快搜：PNR、航班 UO862/863、訂房碼、車站名、文件..."
            className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-white border border-[#D8D2C5] text-sm text-[#141E2E] placeholder:text-[#94A3B8] shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#141E2E]"
              aria-label="清除搜尋"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Flights Section (HK Express API Schema) */}
      {filteredFlights.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
              <Plane className="w-4 h-4 text-[#1B365D]" />
              航班預訂（HK Express）
            </h2>
            <span className="text-[11px] font-semibold text-[#64748B]">點擊「編輯」填入 PNR／實付額</span>
          </div>

          {filteredFlights.map((f) => {
            const isEditing = editingFlightId === f.id;
            const statusLabel =
              f.status === 'checked_in'
                ? { text: '已預辦登機', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' }
                : f.status === 'confirmed'
                  ? { text: '已出票確認', cls: 'bg-blue-100 text-blue-800 border-blue-300' }
                  : { text: '截圖報價・未入 PNR', cls: 'bg-amber-100 text-amber-900 border-amber-300' };

            return (
              <div
                key={f.id}
                className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-black text-[#1B365D]">{f.flightNumber}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusLabel.cls}`}>
                        {statusLabel.text}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">來源：{f.apiSource}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingFlightId(isEditing ? null : f.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#F3EFE6] text-[#1B365D] hover:bg-[#E7E0D1]"
                  >
                    {isEditing ? (
                      <>
                        <Save className="w-3.5 h-3.5" /> 完成
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" /> 編輯
                      </>
                    )}
                  </button>
                </div>

                {/* Route & Time Grid */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-[#FAF8F4] border border-[#ECE7DC] rounded-xl p-3">
                  <div>
                    <div className="text-[11px] text-[#64748B] font-semibold">出發 ({f.departTerminal})</div>
                    <div className="text-sm font-extrabold text-[#141E2E]">{f.departAirport.split(' ')[0]}</div>
                    <div className="text-xs font-bold text-[#1B365D] tabular-nums">
                      {f.departTime} {f.departTimezone}
                    </div>
                  </div>
                  <div className="text-[#C83E2B] font-bold text-sm">→</div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#64748B] font-semibold">抵達 ({f.arriveTerminal})</div>
                    <div className="text-sm font-extrabold text-[#141E2E]">{f.arriveAirport.split(' ')[0]}</div>
                    <div className="text-xs font-bold text-[#1B365D] tabular-nums">
                      {f.arriveTime} {f.arriveTimezone}
                    </div>
                  </div>
                </div>

                {/* PNR & Price Summary */}
                {!isEditing ? (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#F8F6F1] rounded-xl p-2.5 border border-[#E5E0D5] flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#64748B]">PNR 訂位代號</div>
                        <div className="font-extrabold text-[#141E2E] truncate">
                          {f.pnrCode || '未填入'}
                        </div>
                      </div>
                      {f.pnrCode && (
                        <button
                          type="button"
                          onClick={() => copyValue(`pnr-${f.id}`, f.pnrCode)}
                          className="p-1.5 rounded-lg bg-white border border-[#D8D2C5]"
                          aria-label="複製 PNR"
                        >
                          {copiedKey === `pnr-${f.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#475569]" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="bg-[#F8F6F1] rounded-xl p-2.5 border border-[#E5E0D5]">
                      <div className="text-[11px] text-[#64748B]">
                        {f.actualPaidHkd !== null ? '實付金額（連稅行李）' : '截圖顯示票價'}
                      </div>
                      <div className="font-extrabold text-[#141E2E]">
                        HK${f.actualPaidHkd !== null ? f.actualPaidHkd : f.displayPriceHkd}
                        {f.actualPaidHkd === null && (
                          <span className="text-[10px] font-medium text-[#B45309] ml-1">（未連稅）</span>
                        )}
                      </div>
                    </div>

                    <div className="col-span-2 flex items-center justify-between text-[11px] text-[#475569] px-1">
                      <span>行李：{f.baggageAllowance}</span>
                      <span>座位：{f.seat}</span>
                      {f.ticketNumber && <span>票號：{f.ticketNumber}</span>}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">航空公司</span>
                        <input
                          type="text"
                          value={f.airline}
                          onChange={(e) => onUpdateFlight(f.id, { airline: e.target.value })}
                          placeholder="例如：HK Express (香港快運)"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">航班編號</span>
                        <input
                          type="text"
                          value={f.flightNumber}
                          onChange={(e) =>
                            onUpdateFlight(f.id, { flightNumber: e.target.value.toUpperCase() })
                          }
                          placeholder="例如：UO862"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">出發機場</span>
                        <input
                          type="text"
                          value={f.departAirport}
                          onChange={(e) => onUpdateFlight(f.id, { departAirport: e.target.value })}
                          placeholder="例如：香港國際機場 (HKG)"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">出發航廈 / 時間</span>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={f.departTerminal}
                            onChange={(e) => onUpdateFlight(f.id, { departTerminal: e.target.value })}
                            placeholder="T2"
                            className="w-12 px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-center"
                          />
                          <input
                            type="text"
                            value={f.departTime}
                            onChange={(e) => onUpdateFlight(f.id, { departTime: e.target.value })}
                            placeholder="2026-11-30 15:45"
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                          />
                        </div>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">抵達機場</span>
                        <input
                          type="text"
                          value={f.arriveAirport}
                          onChange={(e) => onUpdateFlight(f.id, { arriveAirport: e.target.value })}
                          placeholder="例如：關西國際機場 (KIX)"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">抵達航廈 / 時間</span>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={f.arriveTerminal}
                            onChange={(e) => onUpdateFlight(f.id, { arriveTerminal: e.target.value })}
                            placeholder="T1"
                            className="w-12 px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-center"
                          />
                          <input
                            type="text"
                            value={f.arriveTime}
                            onChange={(e) => onUpdateFlight(f.id, { arriveTime: e.target.value })}
                            placeholder="2026-11-30 20:20"
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                          />
                        </div>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">PNR 訂位代號</span>
                        <input
                          type="text"
                          value={f.pnrCode}
                          onChange={(e) =>
                            onUpdateFlight(f.id, { pnrCode: e.target.value.toUpperCase() })
                          }
                          placeholder="例如：ABC123"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">訂單狀態</span>
                        <select
                          value={f.status}
                          onChange={(e) =>
                            onUpdateFlight(f.id, {
                              status: e.target.value as FlightBooking['status'],
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        >
                          <option value="quote">截圖報價（待確認）</option>
                          <option value="confirmed">已付款出票</option>
                          <option value="checked_in">已預辦登機</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">實付總額 (HK$)</span>
                        <input
                          type="number"
                          value={f.actualPaidHkd ?? ''}
                          onChange={(e) =>
                            onUpdateFlight(f.id, {
                              actualPaidHkd: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder={`顯示價 ${f.displayPriceHkd}`}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">機票號碼（可選）</span>
                        <input
                          type="text"
                          value={f.ticketNumber}
                          onChange={(e) => onUpdateFlight(f.id, { ticketNumber: e.target.value })}
                          placeholder="電子機票號"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">行李額</span>
                        <input
                          type="text"
                          value={f.baggageAllowance}
                          onChange={(e) =>
                            onUpdateFlight(f.id, { baggageAllowance: e.target.value })
                          }
                          placeholder="例如：20kg 寄艙 + 7kg 手提"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[#334155] block">座位</span>
                        <input
                          type="text"
                          value={f.seat}
                          onChange={(e) => onUpdateFlight(f.id, { seat: e.target.value })}
                          placeholder="例如：12A"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                        />
                      </label>
                    </div>
                    <label className="space-y-1 block">
                      <span className="font-bold text-[#334155] block">訂單來源 / API</span>
                      <input
                        type="text"
                        value={f.apiSource}
                        onChange={(e) => onUpdateFlight(f.id, { apiSource: e.target.value })}
                        placeholder="例如：HK Express API / 官網訂單"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                      />
                    </label>
                  </div>
                )}

                <ul className="space-y-1 text-xs text-[#475569] border-t border-[#F0ECE3] pt-2">
                  {f.notes.map((n, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-[#1B365D] font-bold">•</span>
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      {/* Hotel Section (Airbnb / Booking API Schema) */}
      {hotelMatches && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5 px-1">
            <BedDouble className="w-4 h-4 text-[#7C2D12]" />
            住宿基地（5 晚・{hotel.checkInDate} → {hotel.checkOutDate}）
          </h2>

          <div className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full border mb-1 ${
                    hotel.status === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300'
                  }`}
                >
                  {hotel.status === 'confirmed' ? '已確認訂房' : '截圖報價・未填確認碼'}
                </span>
                <h3 className="text-base font-extrabold text-[#141E2E]">{hotel.name}</h3>
                <p className="text-xs text-[#64748B]">
                  {hotel.nameJp}｜{hotel.roomSpec}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingHotel((v) => !v)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#F3EFE6] text-[#1B365D] hover:bg-[#E7E0D1]"
              >
                {editingHotel ? (
                  <>
                    <Save className="w-3.5 h-3.5" /> 完成
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3.5 h-3.5" /> 編輯
                  </>
                )}
              </button>
            </div>

            {/* Editable Booking Metadata */}
            {!editingHotel ? (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#F8F6F1] rounded-xl p-2.5 border border-[#E5E0D5] flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#64748B]">訂房確認碼</div>
                    <div className="font-extrabold text-[#141E2E] truncate">
                      {hotel.confirmationCode || '未填入'}
                    </div>
                  </div>
                  {hotel.confirmationCode && (
                    <button
                      type="button"
                      onClick={() => copyValue('hotel-code', hotel.confirmationCode)}
                      className="p-1.5 rounded-lg bg-white border border-[#D8D2C5]"
                    >
                      {copiedKey === 'hotel-code' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#475569]" />
                      )}
                    </button>
                  )}
                </div>

                <div className="bg-[#F8F6F1] rounded-xl p-2.5 border border-[#E5E0D5]">
                  <div className="text-[11px] text-[#64748B]">
                    {hotel.actualPaidHkd !== null ? '實付 5 晚總額' : '截圖顯示價（5 晚）'}
                  </div>
                  <div className="font-extrabold text-[#141E2E]">
                    HK${hotel.actualPaidHkd !== null ? hotel.actualPaidHkd : hotel.displayPriceHkd}
                  </div>
                </div>

                <div className="col-span-2 bg-[#FAF8F4] rounded-xl p-2.5 border border-[#ECE7DC] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#64748B]">
                      來源：{hotel.sourcePlatform}（參考 ID: {hotel.listingId}）
                    </div>
                    <div className="font-semibold text-[#141E2E] truncate">
                      {hotel.addressDisplay}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLocateHotelOnMap}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B365D] text-white font-bold"
                  >
                    <MapPin className="w-3.5 h-3.5" /> 定位
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">酒店 / 住宿名稱</span>
                    <input
                      type="text"
                      value={hotel.name}
                      onChange={(e) => onUpdateHotel({ name: e.target.value })}
                      placeholder="例如：Hotel Arashi Nambaminami No.003"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">日文名稱（可選）</span>
                    <input
                      type="text"
                      value={hotel.nameJp}
                      onChange={(e) => onUpdateHotel({ nameJp: e.target.value })}
                      placeholder="例如：ホテル嵐 難波南 No.003"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">入住日期</span>
                    <input
                      type="date"
                      value={hotel.checkInDate}
                      onChange={(e) => onUpdateHotel({ checkInDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">退房日期</span>
                    <input
                      type="date"
                      value={hotel.checkOutDate}
                      onChange={(e) => onUpdateHotel({ checkOutDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-bold text-[#334155] block">完整地址（同步顯示於地圖與緊急卡）</span>
                  <input
                    type="text"
                    value={hotel.addressDisplay}
                    onChange={(e) => onUpdateHotel({ addressDisplay: e.target.value })}
                    placeholder="例如：大阪市西成區北開 1-3-18"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">地圖緯度 (Lat)</span>
                    <input
                      type="number"
                      step="0.0001"
                      value={hotel.lat}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (Number.isFinite(v)) onUpdateHotel({ lat: v });
                      }}
                      placeholder="34.6520"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">地圖經度 (Lng)</span>
                    <input
                      type="number"
                      step="0.0001"
                      value={hotel.lng}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (Number.isFinite(v)) onUpdateHotel({ lng: v });
                      }}
                      placeholder="135.4906"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">訂房來源平台</span>
                    <input
                      type="text"
                      value={hotel.sourcePlatform}
                      onChange={(e) => onUpdateHotel({ sourcePlatform: e.target.value })}
                      placeholder="Airbnb / Trip.com / Agoda"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">訂房狀態</span>
                    <select
                      value={hotel.status}
                      onChange={(e) =>
                        onUpdateHotel({ status: e.target.value as HotelBooking['status'] })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    >
                      <option value="quote">截圖報價（待確認）</option>
                      <option value="confirmed">已付款確認</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">訂房確認碼</span>
                    <input
                      type="text"
                      value={hotel.confirmationCode}
                      onChange={(e) => onUpdateHotel({ confirmationCode: e.target.value })}
                      placeholder="例如：HMXXXXXX"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">房源 / 訂單 ID</span>
                    <input
                      type="text"
                      value={hotel.listingId}
                      onChange={(e) => onUpdateHotel({ listingId: e.target.value })}
                      placeholder="例如：1503359718888878626"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">實付 5 晚總額 (HK$)</span>
                    <input
                      type="number"
                      value={hotel.actualPaidHkd ?? ''}
                      onChange={(e) =>
                        onUpdateHotel({
                          actualPaidHkd: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder={`顯示價 ${hotel.displayPriceHkd}`}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#334155] block">酒店聯絡電話</span>
                    <input
                      type="tel"
                      value={hotel.contactPhone}
                      onChange={(e) => onUpdateHotel({ contactPhone: e.target.value })}
                      placeholder="+81-6-XXXX-XXXX"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-bold text-[#334155] block">房型備註</span>
                  <input
                    type="text"
                    value={hotel.roomSpec}
                    onChange={(e) => onUpdateHotel({ roomSpec: e.target.value })}
                    placeholder="例如：約 27 平方米・兩張單人床"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                </label>
              </div>
            )}

            {/* Critical Confirmations Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateHotel({ lateCheckInConfirmed: !hotel.lateCheckInConfirmed })
                }
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-bold transition-colors ${
                  hotel.lateCheckInConfirmed
                    ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                    : 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    hotel.lateCheckInConfirmed ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                />
                <span>
                  {hotel.lateCheckInConfirmed
                    ? '已確認：過午夜 (~00:50) 保留房間'
                    : '待確認：11/30 過午夜入住'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateHotel({ luggageStorageConfirmed: !hotel.luggageStorageConfirmed })
                }
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-bold transition-colors ${
                  hotel.luggageStorageConfirmed
                    ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                    : 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    hotel.luggageStorageConfirmed ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                />
                <span>
                  {hotel.luggageStorageConfirmed
                    ? '已確認：12/5 退房後可寄存行李'
                    : '待確認：12/5 退房行李寄存'}
                </span>
              </button>
            </div>

            {/* Address Warning */}
            <div className="flex items-start gap-2 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-2.5 text-xs text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
              <span>{hotel.addressDiscrepancyNote}</span>
            </div>

            {/* 3 Station Access Cards */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-extrabold text-[#475569]">最近三大車站步行指南</div>
              {hotel.stationAccess.map((st, idx) => (
                <div
                  key={idx}
                  className="bg-[#FAF8F4] border border-[#E5E0D5] rounded-xl p-2.5 flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5 text-xs min-w-0">
                    <div className="font-extrabold text-[#141E2E]">
                      {st.station}・<span className="text-[#C83E2B]">{st.exit}</span>
                    </div>
                    <div className="font-semibold text-[#1B365D]">
                      {st.walkTime}（{st.distance}）
                    </div>
                    <div className="text-[#475569]">{st.useCase}</div>
                    {st.warning && (
                      <div className="text-[11px] text-[#991B1B] font-medium pt-0.5">
                        注意：{st.warning}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenOfflineAsset(st.mapAsset, `${st.station} 步行圖`)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8D2C5] text-xs font-bold text-[#1B365D] hover:bg-[#F3EFE6]"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    圖
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SIM & Visit Japan Web */}
      {simMatches && (
        <section className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-2">
          <h2 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-[#2A6F4E]" />
            SIM 卡與入境文件
          </h2>
          <div className="text-xs text-[#273244] space-y-1.5">
            <p>
              <span className="font-bold text-[#2A6F4E]">日本 SIM 卡：</span>
              {simStatus}
            </p>
            <p>
              <span className="font-bold text-[#1B365D]">入境準備：</span>
              持有效香港特區護照一般可免簽停留最多 90 日；出發前於日本官方{' '}
              <span className="font-semibold">Visit Japan Web</span> 填好入境及海關資料並截圖保存 QR Code。
            </p>
          </div>
        </section>
      )}

      {/* Offline Documents & Maps Archive */}
      {filteredAssets.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#1B365D]" />
            已離線儲存文件與原裝交通圖（{filteredAssets.length}）
          </h2>
          <div className="space-y-2">
            {filteredAssets.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onOpenOfflineAsset(doc.path, doc.title)}
                className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#E5E0D5] bg-[#FAF8F4] hover:bg-[#F2EDE3] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      doc.type === 'pdf'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : 'bg-[#E6ECF5] text-[#1B365D]'
                    }`}
                  >
                    {doc.type === 'pdf' ? (
                      <FileText className="w-4 h-4" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#141E2E] truncate">{doc.title}</div>
                    <div className="text-[11px] text-[#546070] truncate">{doc.subtitle}</div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#1B365D] shrink-0">開啟</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
