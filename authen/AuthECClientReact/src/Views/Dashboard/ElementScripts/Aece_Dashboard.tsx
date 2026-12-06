import Highcharts from "highcharts";
import { HighchartsReact } from "highcharts-react-official";
import { useAppSelector, useAppDispatch } from "~/Gadgets/Aecg_Store";
import { selectAccountRows } from "~/Store/Account/Aecu_AccountSelector";
import { useEffect, useState } from "react";
import { GetAccountListThunk } from "~/Store/Account/Aecc_AccountThunk";
import type { AccountDto } from "~/Models/Account/Aecm_Account";

export default function MyChart() {
  const [accArr, setAccArr] = useState<AccountDto[]>([]);
  const fncDispatch = useAppDispatch();

  useEffect(() => {
    const objResult = fncDispatch(
      GetAccountListThunk({ search: "", page: -1, pageSize: -1 }),
    );
    objResult.unwrap().then((res) => {
      setAccArr(res.data);
    });
    return () => {
      objResult.abort();
    };
  }, [fncDispatch]);

  const genderStatistics = {
    female: accArr.filter((acc, index) => acc.gender === 0).length,
    male: accArr.filter((acc, index) => acc.gender === 1).length,
  };

  console.log(genderStatistics.male, genderStatistics.female);
  const options = {
    chart: { type: "pie" },
    title: { text: "Gender" },
    colors: ["#06B6D4", "#FFC0CB"],
    series: [
      {
        name: "Gender",
        data: [
          { name: "MALE", y: genderStatistics.male },
          { name: "FEMAIL", y: genderStatistics.female },
        ],
      },
    ],
    credits: { enabled: false },
  };
  //<span>Dashboard</span>
  return <HighchartsReact highcharts={Highcharts} options={options} />;
}
