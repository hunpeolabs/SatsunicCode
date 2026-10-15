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
long[]a=arr(d.get("values"));int pairs=(int)num(d.get("pairs"));if(pairs==0)return 0;Arrays.sort(a);long lo=0,hi=a[a.length-1]-a[0];while(lo<hi){long m=(lo+hi)/2;int formed=0;for(int i=0;i+1<a.length;)if(a[i+1]-a[i]<=m){formed++;i+=2;}else i++;if(formed>=pairs)hi=m;else lo=m+1;}return lo;
    }
}
