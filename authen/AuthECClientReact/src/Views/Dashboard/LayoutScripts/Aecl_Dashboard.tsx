import { useMemo } from "react";
import {
  SalAjxGetAnalytics,
  SalAjxGetUserStatistics,
} from "~/Controller/Report/Aecc_Report";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { countOf } from "~/Models/Report/Aecm_Report";
import { STR_DASHBOARD_RESOURCE } from "~/Resources/Aecr_Dashboard";
import { Aece_DashboardChart } from "../ElementScripts/Aece_DashboardChart";
import { Aece_StatTile } from "../ElementScripts/Aece_StatTile";
import "../Styles/Aecs_Dashboard.less";

export default function Aecl_Dashboard() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_DASHBOARD_RESOURCE), []);
  const objStatistics = useRequest(SalAjxGetUserStatistics);
  const objAnalytics = useRequest(SalAjxGetAnalytics);
  const strError = objStatistics.strError || objAnalytics.strError;
  const objUsers = objStatistics.objData;
  const arrDocuments = objAnalytics.objData?.documentsByStatus ?? [];

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_DASHBOARD_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_DASHBOARD_DESC}</p>
        </div>
      </header>

      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {strError}
        </p>
      ) : null}

      <div className="stat-grid">
        <Aece_StatTile strLabel={hshLocalLabels.RTXT_STAT_TOTAL} intValue={objUsers?.totalUsers} />
        <Aece_StatTile strLabel={hshLocalLabels.RTXT_STAT_ACTIVE} intValue={objUsers?.activeUsers} />
        <Aece_StatTile strLabel={hshLocalLabels.RTXT_STAT_ADMIN} intValue={objUsers?.adminCount} />
        <Aece_StatTile strLabel={hshLocalLabels.RTXT_STAT_TODAY} intValue={objUsers?.newUsersToday} />
      </div>

      <Aece_DashboardChart
        strTitle={hshLocalLabels.RTXT_CHART_SIGNUPS}
        strSeriesName={hshLocalLabels.RTXT_CHART_USERS}
        strType="column"
        arrItems={objAnalytics.objData?.signUpsByMonth}
        hshLocalLabels={hshLocalLabels}
      />

      <div className="chart-grid">
        <Aece_DashboardChart
          strTitle={hshLocalLabels.RTXT_CHART_DOCUMENTS}
          strSeriesName={hshLocalLabels.RTXT_CHART_DOCUMENT_COUNT}
          strType="bar"
          arrItems={
            objAnalytics.objData
              ? ["saved", "signed", "published"].map((strStatus) => ({
                  name: hshLocalLabels[`RTXT_STATUS_${strStatus.toUpperCase()}`],
                  count: countOf(arrDocuments, strStatus),
                }))
              : undefined
          }
          hshLocalLabels={hshLocalLabels}
        />
        <Aece_DashboardChart
          strTitle={hshLocalLabels.RTXT_CHART_GENDER}
          strSeriesName={hshLocalLabels.RTXT_CHART_USERS}
          strType="bar"
          arrItems={
            objUsers
              ? [
                  { name: hshLocalLabels.RTXT_GENDER_MALE, count: objUsers.maleCount },
                  { name: hshLocalLabels.RTXT_GENDER_FEMALE, count: objUsers.femaleCount },
                ]
              : undefined
          }
          hshLocalLabels={hshLocalLabels}
        />
      </div>
    </div>
  );
}
