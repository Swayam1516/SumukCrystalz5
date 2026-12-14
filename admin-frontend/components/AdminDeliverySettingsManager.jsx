'use client';

import React, { useState } from 'react';
import { Truck, CheckCircle2, ShieldAlert, Save, Loader2, Banknote, Ban } from 'lucide-react';

export default function AdminDeliverySettingsManager({
  deliverySettings,
  setDeliverySettings,
  savingDeliverySettings,
  onSaveDeliverySettings,
  testPincode,
  setTestPincode,
  onTestPincode,
  testResult,
}) {
  const [showAdvancedTiers, setShowAdvancedTiers] = useState(false);

  const isEnabled = deliverySettings.delivery_charges_enabled !== false;
  const isCodEnabled = Boolean(deliverySettings.cod_enabled);
  const standardCharge = Number(deliverySettings.delivery_charge_amount ?? 80);
  const freeThresholdEnabled = Boolean(
    deliverySettings.free_threshold_enabled ?? deliverySettings.is_free_shipping_enabled
  );
  const freeThreshold = Number(
    deliverySettings.free_delivery_threshold ?? deliverySettings.free_shipping_threshold ?? 5000
  );

  const handleToggleMaster = async () => {
    const nextEnabled = !isEnabled;
    const nextState = {
      ...deliverySettings,
      delivery_charges_enabled: nextEnabled,
      shipping_enabled: nextEnabled,
    };
    setDeliverySettings(nextState);
    await onSaveDeliverySettings(nextState);
  };

  const handleToggleCod = async () => {
    const nextCod = !isCodEnabled;
    const nextState = {
      ...deliverySettings,
      cod_enabled: nextCod,
    };
    setDeliverySettings(nextState);
    await onSaveDeliverySettings(nextState);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Module 4: Global Delivery Charges ON / OFF Control */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-amber-600" />
              Global Delivery Charges &amp; Checkout Controls
            </h2>
            <p className="text-xs text-slate-500">
              Control checkout delivery fees globally across the Cart Drawer, Checkout Summary, and Razorpay server order calculation.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSaveDeliverySettings(deliverySettings)}
            disabled={savingDeliverySettings}
            className="px-6 py-2.5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs uppercase tracking-wider rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {savingDeliverySettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{savingDeliverySettings ? 'Saving...' : 'Save Delivery Settings'}</span>
          </button>
        </div>

        {/* Master ON / OFF Switch Card */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            isEnabled
              ? 'bg-amber-50/60 border-amber-300'
              : 'bg-emerald-50/70 border-emerald-300'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isEnabled ? (
                <ShieldAlert className="w-5 h-5 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              )}
              <span className="text-sm font-serif font-bold text-slate-900">
                Delivery Charges Switch:{' '}
                <span className={isEnabled ? 'text-amber-700' : 'text-emerald-700'}>
                  {isEnabled ? 'ENABLED' : 'DISABLED (Free Delivery Mode)'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-700 font-medium">
              {isEnabled
                ? `Delivery charges are currently ON — Customers will be billed ₹${standardCharge.toLocaleString('en-IN')} at checkout${
                    freeThresholdEnabled ? ` (Free above ₹${freeThreshold.toLocaleString('en-IN')})` : ''
                  }.`
                : 'Delivery charges are currently OFF — Customers will get Free Delivery at checkout'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleMaster}
            disabled={savingDeliverySettings}
            className={`relative inline-flex items-center gap-3 px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer flex-shrink-0 ${
              isEnabled
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isEnabled ? 'bg-amber-200 animate-pulse' : 'bg-emerald-200 animate-pulse'
              }`}
            />
            <span>{isEnabled ? 'Turn OFF (Free Delivery)' : 'Turn ON Delivery Fee'}</span>
          </button>
        </div>

        {/* Cash on Delivery (COD) Switch Card */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            isCodEnabled
              ? 'bg-emerald-50/70 border-emerald-300'
              : 'bg-slate-50 border-slate-300'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isCodEnabled ? (
                <Banknote className="w-5 h-5 text-emerald-600" />
              ) : (
                <Ban className="w-5 h-5 text-slate-500" />
              )}
              <span className="text-sm font-serif font-bold text-slate-900">
                Cash on Delivery (COD) Switch:{' '}
                <span className={isCodEnabled ? 'text-emerald-700' : 'text-slate-600'}>
                  {isCodEnabled ? 'ENABLED' : 'DISABLED (Prepaid Only)'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-700 font-medium">
              {isCodEnabled
                ? 'Cash on Delivery (COD) is currently ON — Customers can choose COD alongside Razorpay at checkout.'
                : 'Cash on Delivery (COD) is currently OFF — Checkout accepts prepaid Razorpay payments only.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleCod}
            disabled={savingDeliverySettings}
            className={`relative inline-flex items-center gap-3 px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer flex-shrink-0 ${
              isCodEnabled
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isCodEnabled ? 'bg-rose-200 animate-pulse' : 'bg-emerald-200 animate-pulse'
              }`}
            />
            <span>{isCodEnabled ? 'Turn OFF COD' : 'Turn ON COD'}</span>
          </button>
        </div>

        {/* Standard Charge & Optional Free Threshold */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="text-xs font-bold text-slate-800 block">
              Standard Delivery Charge Amount (₹)
            </label>
            <input
              type="number"
              min="0"
              value={standardCharge}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value || 0));
                setDeliverySettings((s) => ({
                  ...s,
                  delivery_charge_amount: val,
                  shipping_fee: val,
                }));
              }}
              className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-amber-700 focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-slate-500">
              Applied cleanly on Cart Drawer, Checkout Summary, and Razorpay backend order creation when Delivery Charges are ON.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer">
              <span>Optional Free Delivery Threshold (₹)</span>
              <input
                type="checkbox"
                checked={freeThresholdEnabled}
                onChange={(e) =>
                  setDeliverySettings((s) => ({
                    ...s,
                    free_threshold_enabled: e.target.checked,
                    is_free_shipping_enabled: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-amber-600 cursor-pointer"
              />
            </label>
            <input
              type="number"
              min="0"
              disabled={!freeThresholdEnabled}
              value={freeThreshold}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value || 0));
                setDeliverySettings((s) => ({
                  ...s,
                  free_delivery_threshold: val,
                  free_shipping_threshold: val,
                }));
              }}
              className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-500 disabled:opacity-50"
            />
            <p className="text-[11px] text-slate-500">
              When enabled, orders with subtotal &ge; ₹{freeThreshold.toLocaleString('en-IN')} automatically receive Free Delivery.
            </p>
          </div>
        </div>

        {/* Collapsible Radial Distance Tiers & Simulator */}
        <div className="border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setShowAdvancedTiers((s) => !s)}
            className="text-xs font-semibold text-slate-600 hover:text-amber-700 cursor-pointer"
          >
            {showAdvancedTiers ? 'Hide Regional Distance Tiers & Pincode Simulator' : 'Show Regional Distance Tiers & Pincode Simulator'}
          </button>

          {showAdvancedTiers && (
            <div className="mt-4 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <span className="font-mono uppercase text-amber-700 font-bold block">Origin Dispatch Hub</span>
                  <div>
                    <label className="text-slate-600 block mb-1">City</label>
                    <input
                      type="text"
                      value={deliverySettings.origin_city || 'Pune'}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, origin_city: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1">State</label>
                    <input
                      type="text"
                      value={deliverySettings.origin_state || 'Maharashtra'}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, origin_state: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                    />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <span className="font-mono uppercase text-amber-700 font-bold block">Tier 1: Pune Local</span>
                  <div>
                    <label className="text-slate-600 block mb-1">Max Km</label>
                    <input
                      type="number"
                      value={deliverySettings.tier_1_max_km || 50}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_1_max_km: Number(e.target.value) }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1">Fee (₹)</label>
                    <input
                      type="number"
                      value={deliverySettings.tier_1_fee !== undefined ? deliverySettings.tier_1_fee : 50}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_1_fee: Number(e.target.value) }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-amber-700 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <span className="font-mono uppercase text-purple-700 font-bold block">Tier 2: Regional</span>
                  <div>
                    <label className="text-slate-600 block mb-1">Max Km</label>
                    <input
                      type="number"
                      value={deliverySettings.tier_2_max_km || 150}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_2_max_km: Number(e.target.value) }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1">Fee (₹)</label>
                    <input
                      type="number"
                      value={deliverySettings.tier_2_fee !== undefined ? deliverySettings.tier_2_fee : 100}
                      onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_2_fee: Number(e.target.value) }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-amber-700 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="text-xs font-mono uppercase text-amber-700 font-bold block">
                  Interactive Pincode Rate Calculator
                </span>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    maxLength={6}
                    value={testPincode}
                    onChange={(e) => setTestPincode(e.target.value)}
                    placeholder="Enter 6-digit Indian PIN (e.g. 411001, 400001)..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-2 text-xs font-mono text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={onTestPincode}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white cursor-pointer"
                  >
                    Calculate Fee
                  </button>
                </div>

                {testResult && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs flex justify-between items-center shadow-sm">
                    {testResult.error ? (
                      <span className="text-rose-600 font-medium">{testResult.error}</span>
                    ) : (
                      <>
                        <div>
                          <span className="font-bold text-slate-900">{testResult.region}</span> • {testResult.tier} ({testResult.distanceKm} km)
                        </div>
                        <div className="font-bold text-amber-700 text-sm font-mono">
                          ₹{isEnabled ? testResult.calculatedFee : 0} Delivery
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

