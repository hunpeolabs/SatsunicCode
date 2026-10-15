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
List<String>a=new ArrayList<>();for(Object o:list(d.get("products")))a.add(str(o));Collections.sort(a);String word=str(d.get("searchWord"));List<Object>out=new ArrayList<>();for(int n=1;n<=word.length();n++){String p=word.substring(0,n);int lo=0,hi=a.size();while(lo<hi){int m=(lo+hi)/2;if(a.get(m).compareTo(p)<0)lo=m+1;else hi=m;}List<String>row=new ArrayList<>();for(int i=lo;i<Math.min(lo+3,a.size());i++)if(a.get(i).startsWith(p))row.add(a.get(i));out.add(row);}return out;
    }
}
