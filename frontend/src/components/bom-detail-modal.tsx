'use client';

import { useMemo, useState } from 'react';
import {
  X,
  Layers,
  ShieldAlert,
  Pencil,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { BOMItem, MenuItem, Ingredient, STATIONS } from '@/lib/types';

interface BOMDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuItem: MenuItem | null;
  ingredients: Ingredient[];
  onSaveBOM?: (menuItemId: string, newBOM: BOMItem[]) => Promise<void>;
}

interface DraftBOMRow {
  ingredientId: string;
  quantity: string;
  ingredientName?: string;
  unit?: string;
}

export function BOMDetailModal({
  isOpen,
  onClose,
  menuItem,
  ingredients,
  onSaveBOM,
}: BOMDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftRows, setDraftRows] = useState<DraftBOMRow[]>([]);
  const [newIngredientId, setNewIngredientId] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Map O(1) tra cứu nhanh thông tin nguyên liệu trong kho chi nhánh
  const ingredientMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients],
  );

  // Danh sách topping có cấu hình BOM
  const toppingsWithBom = useMemo(() => {
    if (!menuItem?.options?.toppings) return [];
    return menuItem.options.toppings
      .map((top) => {
        const bomList: BOMItem[] =
          top.bom && top.bom.length > 0
            ? top.bom
            : top.ingredientId && top.quantity
              ? [{ ingredientId: top.ingredientId, quantity: top.quantity }]
              : [];
        return { ...top, resolvedBom: bomList };
      })
      .filter((t) => t.resolvedBom.length > 0);
  }, [menuItem]);

  // Danh sách nguyên liệu chưa có trong công thức hiện tại (dùng cho dropdown thêm mới)
  const availableIngredientsToAdd = useMemo(() => {
    const usedIds = new Set(draftRows.map((r) => r.ingredientId));
    return ingredients.filter((i) => !usedIds.has(i.id));
  }, [ingredients, draftRows]);

  if (!isOpen || !menuItem) return null;

  const stationInfo = STATIONS[menuItem.station] || STATIONS.hot;

  // Dữ liệu BOM đang hiển thị (nếu đang chỉnh sửa thì tính preview realtime theo draftRows)
  const activeBom: BOMItem[] = isEditing
    ? draftRows
        .map((r) => ({
          ingredientId: r.ingredientId,
          quantity: Number(r.quantity),
          ingredientName: r.ingredientName,
          unit: r.unit,
        }))
        .filter((r) => Number.isFinite(r.quantity) && r.quantity > 0)
    : menuItem.bom;

  // Tính chi phí vốn ước tính dựa trên BOM (COGS)
  const totalCost = activeBom.reduce((sum, item) => {
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing) return sum;
    return sum + item.quantity * ing.costPrice;
  }, 0);

  const grossMarginPercent =
    menuItem.price > 0
      ? Math.round(((menuItem.price - totalCost) / menuItem.price) * 100)
      : 0;

  // Tính số suất tối đa có thể làm dựa trên tồn kho hiện tại (tránh Infinity khi BOM rỗng)
  const maxPortions: number | null =
    activeBom.length === 0
      ? null
      : Math.min(
          ...activeBom.map((item) => {
            const ing = ingredientMap.get(item.ingredientId);
            if (!ing || item.quantity <= 0) return 0;
            return Math.floor(ing.stock / item.quantity);
          }),
        );

  const startEditing = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setDraftRows(
      menuItem.bom.map((b) => ({
        ingredientId: b.ingredientId,
        quantity: String(b.quantity),
        ingredientName: b.ingredientName,
        unit: b.unit,
      })),
    );
    setNewIngredientId('');
    setNewQuantity('');
    setIsEditing(true);
  };

  const handleAddDraftIngredient = () => {
    setErrorMsg('');
    if (!newIngredientId) {
      setErrorMsg('Vui lòng chọn một nguyên liệu từ danh sách kho.');
      return;
    }
    const qty = Number(newQuantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setErrorMsg('Định lượng nguyên liệu phải là số lớn hơn 0.');
      return;
    }
    if (draftRows.some((r) => r.ingredientId === newIngredientId)) {
      setErrorMsg('Nguyên liệu này đã có trong công thức.');
      return;
    }

    const ing = ingredientMap.get(newIngredientId);
    setDraftRows((prev) => [
      ...prev,
      {
        ingredientId: newIngredientId,
        quantity: String(qty),
        ingredientName: ing?.name,
        unit: ing?.unit,
      },
    ]);
    setNewIngredientId('');
    setNewQuantity('');
  };

  const handleUpdateDraftQuantity = (ingredientId: string, value: string) => {
    setDraftRows((prev) =>
      prev.map((row) =>
        row.ingredientId === ingredientId ? { ...row, quantity: value } : row,
      ),
    );
  };

  const handleRemoveDraftRow = (ingredientId: string) => {
    setDraftRows((prev) => prev.filter((row) => row.ingredientId !== ingredientId));
  };

  const handleSave = async () => {
    if (!onSaveBOM) return;
    setErrorMsg('');
    setSuccessMsg('');

    const parsedBom: BOMItem[] = [];
    const seen = new Set<string>();

    for (const row of draftRows) {
      const qty = Number(row.quantity);
      if (!row.ingredientId || seen.has(row.ingredientId)) {
        setErrorMsg('Công thức có nguyên liệu bị trùng hoặc không hợp lệ.');
        return;
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        const ing = ingredientMap.get(row.ingredientId);
        setErrorMsg(
          `Định lượng của "${ing?.name || row.ingredientName || row.ingredientId}" phải lớn hơn 0.`,
        );
        return;
      }
      seen.add(row.ingredientId);
      const ing = ingredientMap.get(row.ingredientId);
      parsedBom.push({
        ingredientId: row.ingredientId,
        quantity: qty,
        ingredientName: ing?.name || row.ingredientName,
        unit: ing?.unit || row.unit,
      });
    }

    setIsSaving(true);
    try {
      await onSaveBOM(menuItem.id, parsedBom);
      setIsEditing(false);
      setSuccessMsg('Đã lưu công thức định lượng BOM thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu công thức BOM. Vui lòng thử lại.';
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedNewIng = newIngredientId ? ingredientMap.get(newIngredientId) : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 text-slate-100 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-800 relative max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          aria-label="Đóng cửa sổ"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3 border-b border-slate-800 pb-4 mb-4 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h3 className="text-lg font-bold text-white truncate">
                {menuItem.name}
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {stationInfo.name}
              </span>
              {isEditing && (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Đang chỉnh sửa
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Công thức định lượng nguyên vật liệu (BOM - Bill of Materials)
            </p>
          </div>
        </div>

        {/* Thống kê nhanh */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div className="bg-slate-950 p-2.5 rounded-2xl border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block">Giá bán</span>
            <strong className="text-sm text-white font-mono">
              {menuItem.price.toLocaleString('vi-VN')} đ
            </strong>
          </div>
          <div className="bg-slate-950 p-2.5 rounded-2xl border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block">Chi phí vốn (COGS)</span>
            <strong className="text-sm text-emerald-400 font-mono">
              {Math.round(totalCost).toLocaleString('vi-VN')} đ
            </strong>
            {activeBom.length > 0 && menuItem.price > 0 && (
              <span className="block text-[10px] text-slate-500">
                Biên lãi ~{grossMarginPercent}%
              </span>
            )}
          </div>
          <div className="bg-slate-950 p-2.5 rounded-2xl border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block">Khả năng phục vụ</span>
            <strong
              className={`text-sm font-mono ${
                maxPortions === null
                  ? 'text-slate-400'
                  : maxPortions <= 5
                    ? 'text-rose-400 font-extrabold'
                    : 'text-white'
              }`}
            >
              {maxPortions === null ? 'Chưa có BOM' : `~${maxPortions} suất`}
            </strong>
          </div>
        </div>

        {/* Thông báo lỗi / thành công */}
        {errorMsg && (
          <div className="mb-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Nội dung chính: Chế độ xem hoặc chế độ chỉnh sửa */}
        <div className="flex-1 overflow-y-auto pr-1 mb-4 space-y-4">
          {!isEditing ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Thành phần cấu thành (Định lượng cho 1 suất)
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    {menuItem.bom.length} nguyên liệu
                  </span>
                </div>

                {menuItem.bom.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-950 border border-dashed border-slate-800 text-center">
                    <p className="text-xs text-slate-400 mb-3">
                      Món ăn này chưa được thiết lập công thức định lượng nguyên liệu.
                    </p>
                    {onSaveBOM && (
                      <button
                        type="button"
                        onClick={startEditing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thiết lập công thức ngay</span>
                      </button>
                    )}
                  </div>
                ) : (
                  menuItem.bom.map((bomItem) => {
                    const ing = ingredientMap.get(bomItem.ingredientId);
                    const displayName = ing?.name || bomItem.ingredientName || bomItem.ingredientId;
                    const displayUnit = ing?.unit || bomItem.unit || '';
                    const isLowStock = ing ? ing.stock <= ing.minThreshold : false;
                    const portionsLeft =
                      ing && bomItem.quantity > 0
                        ? Math.floor(ing.stock / bomItem.quantity)
                        : 0;

                    return (
                      <div
                        key={bomItem.ingredientId}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800/80"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center flex-wrap gap-1.5 font-bold text-xs text-white">
                            <span>{displayName}</span>
                            {!ing && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold border border-amber-500/30">
                                Chưa có trong kho chi nhánh
                              </span>
                            )}
                            {ing && isLowStock && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 font-bold border border-rose-500/30">
                                {ing.stock <= 0 ? 'Hết hàng' : 'Sắp hết'}
                              </span>
                            )}
                          </div>
                          {ing ? (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Tồn kho:{' '}
                              <strong className="text-slate-200">
                                {ing.stock.toLocaleString('vi-VN')} {ing.unit}
                              </strong>{' '}
                              (Làm được ~{portionsLeft} suất)
                            </div>
                          ) : (
                            <div className="text-[11px] text-amber-400/80 mt-0.5">
                              Cần nhập kho nguyên liệu này tại chi nhánh để trừ kho tự động
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-extrabold text-amber-400 font-mono">
                            {bomItem.quantity} {displayUnit}
                          </div>
                          {ing && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              ~{Math.round(bomItem.quantity * ing.costPrice).toLocaleString('vi-VN')} đ vốn
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Định lượng BOM của Topping đi kèm */}
              {toppingsWithBom.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      Định lượng Topping cộng thêm ({toppingsWithBom.length})
                    </h4>
                  </div>

                  {toppingsWithBom.map((top) => (
                    <div
                      key={top.id || top.name}
                      className="p-3 rounded-2xl bg-slate-950/70 border border-cyan-500/20 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">{top.name}</span>
                        <span className="text-[11px] font-mono text-cyan-400">
                          +{top.price.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                      {top.resolvedBom.map((tb) => {
                        const ing = ingredientMap.get(tb.ingredientId);
                        const name = ing?.name || tb.ingredientName || tb.ingredientId;
                        const unit = ing?.unit || tb.unit || '';
                        return (
                          <div
                            key={`${top.name}-${tb.ingredientId}`}
                            className="flex items-center justify-between text-[11px] text-slate-400 pl-2"
                          >
                            <span>• {name}</span>
                            <strong className="text-amber-400 font-mono">
                              +{tb.quantity} {unit}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Chỉnh sửa định lượng nguyên liệu (1 suất)
                </h4>
                <span className="text-[11px] text-slate-400">
                  {draftRows.length} thành phần
                </span>
              </div>

              {draftRows.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                  Chưa có nguyên liệu nào. Chọn nguyên liệu ở khung bên dưới để thêm vào công thức.
                </div>
              ) : (
                <div className="space-y-2">
                  {draftRows.map((row) => {
                    const ing = ingredientMap.get(row.ingredientId);
                    const displayName = ing?.name || row.ingredientName || row.ingredientId;
                    const displayUnit = ing?.unit || row.unit || '';
                    const numericQty = Number(row.quantity);
                    const rowCost =
                      ing && Number.isFinite(numericQty) && numericQty > 0
                        ? Math.round(numericQty * ing.costPrice)
                        : 0;

                    return (
                      <div
                        key={row.ingredientId}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-slate-950 border border-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-white truncate">
                            {displayName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {ing
                              ? `Tồn: ${ing.stock.toLocaleString('vi-VN')} ${ing.unit} • ~${rowCost.toLocaleString('vi-VN')} đ`
                              : 'Chưa có trong kho chi nhánh'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min="0.001"
                            step="any"
                            value={row.quantity}
                            onChange={(e) =>
                              handleUpdateDraftQuantity(row.ingredientId, e.target.value)
                            }
                            aria-label={`Định lượng ${displayName}`}
                            className="w-24 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-right font-mono font-bold text-xs text-amber-400 focus:outline-none focus:border-amber-500"
                          />
                          <span className="text-[11px] font-mono text-slate-400 w-10">
                            {displayUnit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDraftRow(row.ingredientId)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                            title="Xóa nguyên liệu khỏi công thức"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Khung thêm nguyên liệu mới */}
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  + Thêm nguyên liệu vào công thức
                </span>
                {availableIngredientsToAdd.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Tất cả nguyên liệu trong kho chi nhánh đã có trong công thức này.
                  </p>
                ) : (
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <select
                      value={newIngredientId}
                      onChange={(e) => setNewIngredientId(e.target.value)}
                      className="flex-1 min-w-[180px] px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="">-- Chọn nguyên liệu --</option>
                      {availableIngredientsToAdd.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      value={newQuantity}
                      onChange={(e) => setNewQuantity(e.target.value)}
                      placeholder={selectedNewIng ? `SL (${selectedNewIng.unit})` : 'Định lượng'}
                      className="w-28 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddDraftIngredient}
                      className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-200 flex items-center gap-2 mb-4">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            Khi Bếp KDS bấm &quot;Hoàn thành&quot;, định lượng trên sẽ được tự động trừ trực tiếp khỏi cơ sở dữ liệu kho.
          </span>
        </div>

        {/* Footer Buttons */}
        {!isEditing ? (
          <div className="flex gap-2.5">
            {onSaveBOM && (
              <button
                type="button"
                onClick={startEditing}
                className="flex-1 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Chỉnh sửa định lượng</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition-colors cursor-pointer"
            >
              Đóng cửa sổ
            </button>
          </div>
        ) : (
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setErrorMsg('');
              }}
              disabled={isSaving}
              className="flex-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy thay đổi
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu công thức BOM'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
