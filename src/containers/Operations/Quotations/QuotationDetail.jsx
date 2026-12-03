import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Empty, Spin, Tabs } from "antd";
import useQuotation, { STATUS_LABELS } from "../../../hooks/useQuotation";
import QuotationDetailHeader from "../../../components/operations/Quotations/QuotationDetailHeader";
import QuotationOverview from "../../../components/operations/Quotations/QuotationOverview";
import DamageAssessment from "../../../components/operations/Quotations/DamageAssessment";
import QuotationEstimate from "../../../components/operations/Quotations/QuotationEstimate";

const QuotationDetail = () => {
  const { quotationId } = useParams();
  const navigate = useNavigate();
  const quotationData = useQuotation(quotationId);

  if (quotationData.loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spin size="large" />
      </div>
    );
  }

  if (!quotationData.quotation) {
    return (
      <div className="p-6">
        <Empty description="Cotización no encontrada" />
      </div>
    );
  }

  const { quotation } = quotationData;

  return (
    <div className="p-6 space-y-6 bg-slate-50 min-h-screen">
      <QuotationDetailHeader
        quotation={quotation}
        nextStatuses={quotationData.nextStatuses}
        statusLabels={STATUS_LABELS}
        saving={quotationData.saving}
        onBack={() => navigate("/operations/quotations")}
        onUpdateStatus={quotationData.updateStatus}
      />
      <Tabs
        defaultActiveKey="overview"
        items={[
          {
            key: "overview",
            label: "Resumen y Vehículo",
            children: <QuotationOverview quotation={quotation} />,
          },
          {
            key: "damage",
            label: `Evaluación de Daños (${quotationData.damageItems.length})`,
            children: (
              <DamageAssessment
                damageItems={quotationData.damageItems}
                generalObservations={quotationData.generalObservations}
                saving={quotationData.saving}
                onObservationsChange={quotationData.setGeneralObservations}
                onAddRow={quotationData.addDamageRow}
                onUpdateItem={quotationData.updateDamageItem}
                onRemoveItem={quotationData.removeDamageItem}
                onSave={quotationData.saveDamageAssessment}
              />
            ),
          },
          {
            key: "estimate",
            label: `Presupuesto y Revisiones (${quotation.revisions?.length || 0})`,
            children: (
              <QuotationEstimate
                quotation={quotation}
                operationsCatalog={quotationData.operationsCatalog}
                employees={quotationData.employees}
                lineItems={quotationData.lineItems}
                discountTotal={quotationData.discountTotal}
                taxRate={quotationData.taxRate}
                changeSummary={quotationData.changeSummary}
                totals={quotationData.totals}
                saving={quotationData.saving}
                onDiscountChange={quotationData.setDiscountTotal}
                onTaxRateChange={quotationData.setTaxRate}
                onChangeSummaryChange={quotationData.setChangeSummary}
                onAddLineItem={quotationData.addLineItem}
                onUpdateLineItem={quotationData.updateLineItem}
                onRemoveLineItem={quotationData.removeLineItem}
                onSave={quotationData.saveRevision}
              />
            ),
          },
        ]}
      />
    </div>
  );
};

export default QuotationDetail;