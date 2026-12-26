import Highcharts from "highcharts";
import { HighchartsReact } from "highcharts-react-official";
import { useMemo } from "react";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { NameCount } from "~/Models/Report/Aecm_Report";

type DashboardChartProps = {
  strTitle: string;
  strSeriesName: string;
  strType: "column" | "bar";
  arrItems?: NameCount[];
  hshLocalLabels: LabelTable;
};

// Colors are CSS variables, so the chart follows the light and dark theme without a redraw.
function buildOptions(
  strType: "column" | "bar",
  strSeriesName: string,
  arrItems: NameCount[],
): Highcharts.Options {
  const objTextStyle = { color: "var(--text)", fontSize: "13px" };
  return {
    chart: {
      type: strType,
      height: strType === "column" ? 280 : 60 + arrItems.length * 44,
      backgroundColor: "transparent",
      style: { fontFamily: "inherit" },
    },
    title: { text: undefined },
    credits: { enabled: false },
    legend: { enabled: false },
    accessibility: { enabled: false },
    xAxis: {
      categories: arrItems.map((objItem) => objItem.name),
      labels: { style: objTextStyle },
      lineColor: "var(--border)",
      tickLength: 0,
    },
    yAxis: {
      title: { text: undefined },
      allowDecimals: false,
      min: 0,
      // Every bar of the short charts shows its value, so they need no scale.
      visible: strType === "column",
      gridLineColor: "var(--border)",
      labels: { style: objTextStyle },
    },
    tooltip: {
      backgroundColor: "var(--bg)",
      borderColor: "var(--border)",
      style: { color: "var(--text-h)", fontSize: "13px" },
      headerFormat: "{point.key}<br/>",
      pointFormat: "{series.name}: <b>{point.y}</b>",
    },
    plotOptions: {
      series: { animation: false },
      column: { maxPointWidth: 24, borderWidth: 0, borderRadius: 4 },
      bar: {
        maxPointWidth: 20,
        borderWidth: 0,
        borderRadius: 4,
        dataLabels: {
          enabled: true,
          style: { color: "var(--text-h)", fontSize: "13px", textOutline: "none" },
        },
      },
    },
    series: [
      {
        type: strType,
        name: strSeriesName,
        color: "var(--accent)",
        data: arrItems.map((objItem) => objItem.count),
      },
    ],
  };
}

export function Aece_DashboardChart({
  strTitle,
  strSeriesName,
  strType,
  arrItems,
  hshLocalLabels,
}: DashboardChartProps) {
  const objOptions = useMemo(
    () => (arrItems ? buildOptions(strType, strSeriesName, arrItems) : null),
    [strType, strSeriesName, arrItems],
  );

  return (
    <section className="panel">
      <h2 className="panel__title">{strTitle}</h2>
      {objOptions && arrItems ? (
        <>
          <div aria-hidden="true">
            <HighchartsReact highcharts={Highcharts} options={objOptions} />
          </div>
          <details className="chart-data">
            <summary>{hshLocalLabels.RTXT_CHART_SHOW_DATA}</summary>
            <table>
              <tbody>
                {arrItems.map((objItem) => (
                  <tr key={objItem.name}>
                    <th scope="row">{objItem.name}</th>
                    <td>{objItem.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      ) : (
        <div className="chart-placeholder" />
      )}
    </section>
  );
}
