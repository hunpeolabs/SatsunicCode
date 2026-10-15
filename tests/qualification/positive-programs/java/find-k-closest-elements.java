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
long[]a=arr(d.get("values"));int k=(int)num(d.get("k")),lo=0,hi=a.length-k;long x=num(d.get("x"));if(k==0)return new ArrayList<>();while(lo<hi){int mid=(lo+hi)/2;if(x-a[mid]>a[mid+k]-x)lo=mid+1;else hi=mid;}return boxed(Arrays.copyOfRange(a,lo,lo+k));
    }
}
