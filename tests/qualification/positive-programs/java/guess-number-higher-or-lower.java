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
long lo=1,hi=num(d.get("n")),secret=num(d.get("secret"));List<Object>out=new ArrayList<>();while(lo<=hi){long g=lo+(hi-lo)/2;int reply=Long.compare(secret,g);Map<String,Object>v=new LinkedHashMap<>();v.put("guess",g);v.put("reply",reply);out.add(v);if(reply==0)break;if(reply<0)hi=g-1;else lo=g+1;}return out;
    }
}
