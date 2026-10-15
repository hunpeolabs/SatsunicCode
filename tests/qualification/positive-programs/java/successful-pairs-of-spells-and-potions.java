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
long[]p=arr(d.get("potions"));Arrays.sort(p);long target=num(d.get("success"));List<Integer>out=new ArrayList<>();for(long s:arr(d.get("spells"))){int lo=0,hi=p.length;while(lo<hi){int m=(lo+hi)/2;if(s*p[m]>=target)hi=m;else lo=m+1;}out.add(p.length-lo);}return out;
    }
}
