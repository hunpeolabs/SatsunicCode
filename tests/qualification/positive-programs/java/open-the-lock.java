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
boolean[] seen=new boolean[10000];for(Object s:list(d.get("deadends")))seen[Integer.parseInt(str(s))]=true;int end=Integer.parseInt(str(d.get("target")));if(seen[0]||seen[end])return -1;List<int[]> q=new ArrayList<>();q.add(new int[]{0,0});seen[0]=true;for(int i=0;i<q.size();i++){int[] t=q.get(i);if(t[0]==end)return t[1];for(int place=1;place<=1000;place*=10){int digit=t[0]/place%10;for(int delta:new int[]{-1,1}){int next=t[0]+(((digit+delta+10)%10)-digit)*place;if(!seen[next]){seen[next]=true;q.add(new int[]{next,t[1]+1});}}}}return -1;
    }
}
