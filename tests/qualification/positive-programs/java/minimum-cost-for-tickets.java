import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] days=arr(d.get("days")),cost=arr(d.get("costs"));int last=days.length==0?0:(int)days[days.length-1];boolean[] travel=new boolean[last+1];for(long day:days)travel[(int)day]=true;long[] dp=new long[last+1];for(int day=1;day<=last;day++)dp[day]=travel[day]?Math.min(dp[day-1]+cost[0],Math.min(dp[Math.max(0,day-7)]+cost[1],dp[Math.max(0,day-30)]+cost[2])):dp[day-1];return dp[last];
    }
}
