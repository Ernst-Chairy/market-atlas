"""Strictly negative term-spread runs on consecutive published observations.
No calendar-day estimation, filling, recession claim, or extrapolation.
"""
from .curves import MONTHS

PAIRS={"10y2y":(120,24),"10y3m":(120,3),"10y5y":(120,60)}

def inversion_episodes(rows,pair_key,start,end):
    long,short=PAIRS[pair_key]
    dates=[row[0] for row in rows]
    i,j=dates.index(start),dates.index(end)
    if j<i:
        raise ValueError("inverted date window")
    l,s=MONTHS.index(long)+1,MONTHS.index(short)+1
    series=[]
    for row in rows[i:j+1]:
        if len(row)!=len(MONTHS)+1 or type(row[l]) is not int or type(row[s]) is not int or (series and row[0]<=series[-1]["date"]):
            raise ValueError("Missing, duplicated or misordered observations")
        series.append({"date":row[0],"spread":row[l]-row[s]})
    episodes=[]
    start_index=None
    def make_episode(a,b):
        low=min(series[a:b+1],key=lambda p:p["spread"])
        return dict(start=series[a]["date"],lastNegative=series[b]["date"],count=b-a+1,
                    min=low["spread"],minDate=low["date"],
                    nextNonnegative=series[b+1] if b+1<len(series) else None,
                    leftCensored=a==0,rightCensored=b==len(series)-1,startIndex=a,endIndex=b)
    for n,p in enumerate(series):
        if p["spread"]<0:
            if start_index is None:
                start_index=n
        elif start_index is not None:
            episodes.append(make_episode(start_index,n-1))
            start_index=None
    if start_index is not None:
        episodes.append(make_episode(start_index,len(series)-1))
    low=min(series,key=lambda p:p["spread"])
    return dict(sample=len(series),negative=sum(p["spread"]<0 for p in series),
                flat=sum(p["spread"]==0 for p in series),positive=sum(p["spread"]>0 for p in series),
                min=low,minDate=low["date"],minSpread=low["spread"],latest=series[-1],
                longest=max((e["count"] for e in episodes),default=0),episodes=episodes,series=series)
