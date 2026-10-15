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
long[]a=arr(d.get("values"));Arrays.sort(a);long target=num(d.get("target")),mod=1000000007,out=0;long[]p=new long[a.length+1];p[0]=1;for(int i=1;i<p.length;i++)p[i]=2*p[i-1]%mod;int i=0,j=a.length-1;while(i<=j)if(a[i]+a[j]<=target){out=(out+p[j-i])%mod;i++;}else j--;return out;
    }
}
