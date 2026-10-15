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
List<Object>a=list(d.get("matrix"));if(a.isEmpty())return false;int w=list(a.get(0)).size(),lo=0,hi=a.size()*w-1;long target=num(d.get("target"));while(lo<=hi){int m=(lo+hi)/2;long v=num(list(a.get(m/w)).get(m%w));if(v==target)return true;if(v<target)lo=m+1;else hi=m-1;}return false;
    }
}
