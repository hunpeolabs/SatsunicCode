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
int n=(int)num(d.get("length"));if(n==0)return 1;long a=1,e=1,i=1,o=1,u=1,mod=1000000007L;for(int step=1;step<n;step++){long aa=(e+i+u)%mod,ee=(a+i)%mod,ii=(e+o)%mod,oo=i,uu=(i+o)%mod;a=aa;e=ee;i=ii;o=oo;u=uu;}return (a+e+i+o+u)%mod;
    }
}
