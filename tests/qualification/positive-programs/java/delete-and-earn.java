import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static long rob(long[] a,int start,int end){long two=0,one=0;for(int i=start;i<end;i++){long next=Math.max(one,two+a[i]);two=one;one=next;}return one;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] earned=new long[10001];for(long x:arr(d.get("values")))earned[(int)x]+=x;return rob(earned,0,earned.length);
    }
}
